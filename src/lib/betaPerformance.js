import { base44 } from "@/api/data";
import { listAll } from "@/lib/listAll";
import { isStoreInScope } from "@/lib/adminAccess";
import { betaStoreSet, laneBetaMode } from "@/lib/betaLane";
import { storeToday } from "@/lib/storeDate";
import { addRow, blankTotals, measures } from "@/lib/laneMetrics";

// The numbers behind Admin > Beta Performance: speed and sales volume on the lanes that
// run the beta register now, on each of the two register screens. The server totals the
// sales by day and by lane, so the report never loads individual sales.

const SUMS = ["item_count", "checkout_seconds", "tender_seconds", "wait_seconds", "total"];
const sideOf = (row) => (row.beta_register === true ? "beta" : "standard");
// Speed counts every timed sale rung. Sales and revenue count completed sales, as on
// Transactions, so a sale voided or returned later still counts toward speed only.
const blankSide = () => ({ ...blankTotals(), completed: 0, completedRevenue: 0 });
const addTo = (side, row) => {
  addRow(side, row);
  if (row.status === "completed") {
    side.completed += row.count || 0;
    side.completedRevenue += Number(row.sum_total) || 0;
  }
};
const blankPair = () => ({ beta: blankSide(), standard: blankSide() });
const withMeasures = (pair) => ({
  beta: { ...pair.beta, ...measures(pair.beta) },
  standard: { ...pair.standard, ...measures(pair.standard) },
});
const laneKey = (storeId, registerId) => `${storeId || ""}|${registerId || ""}`;

// Every calendar date from the first to the last, both included.
function eachDay(from, to) {
  const days = [];
  const day = new Date(`${from}T00:00:00`);
  const last = new Date(`${to}T00:00:00`);
  while (day <= last) {
    days.push(storeToday(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}

// The cashier lanes running the beta now: their store has it switched on and their own
// setting is Optional or Opens by default.
export function betaLanesNow({ registers, stores, access }) {
  const on = betaStoreSet(stores);
  const cashier = (registers || []).filter((r) => !r.feature_self_checkout && r.store_id && isStoreInScope(access, r.store_id));
  const lanes = cashier
    .filter((r) => laneBetaMode(r, on.has(r.store_id)) !== "off")
    .sort((a, b) => a.store_id.localeCompare(b.store_id) || a.register_id.localeCompare(b.register_id, undefined, { numeric: true }));
  return { lanes, cashierLanes: cashier.length };
}

// Turns the server's totals by day and by lane into the report.
export function shapeBetaPerformance({ dailyRows, laneRows, lanes, from, to }) {
  const totals = blankPair();
  const byDay = new Map();
  for (const row of dailyRows) {
    if (!row.business_date) continue;
    if (!byDay.has(row.business_date)) byDay.set(row.business_date, blankPair());
    addTo(byDay.get(row.business_date)[sideOf(row)], row);
    addTo(totals[sideOf(row)], row);
  }
  const byLane = new Map(lanes.map((r) => [laneKey(r.store_id, r.register_id), { key: laneKey(r.store_id, r.register_id), register: r, ...blankPair() }]));
  for (const row of laneRows) {
    const lane = byLane.get(laneKey(row.store_id, row.register_id));
    if (lane) addTo(lane[sideOf(row)], row);
  }
  const average = (side) => (side.sales > 0 ? Math.round(side.checkout / side.sales) : null);
  return {
    totals: withMeasures(totals),
    lanes: [...byLane.values()].map((lane) => ({ ...lane, ...withMeasures(lane) })),
    days: eachDay(from, to).map((date) => {
      const day = byDay.get(date) || blankPair();
      return {
        date,
        label: new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        betaSeconds: average(day.beta),
        standardSeconds: average(day.standard),
        betaRevenue: +day.beta.completedRevenue.toFixed(2),
        standardRevenue: +day.standard.completedRevenue.toFixed(2),
        sales: day.beta.completed + day.standard.completed,
      };
    }),
  };
}

// from and to are calendar dates (YYYY-MM-DD), both included, matched against the date
// each lane saved on its own sales.
export async function loadBetaPerformance({ from, to, access, stores }) {
  const registers = await listAll(base44.entities.Register);
  const { lanes, cashierLanes } = betaLanesNow({ registers, stores, access });
  if (lanes.length === 0) return { ...shapeBetaPerformance({ dailyRows: [], laneRows: [], lanes, from, to }), cashierLanes, truncated: false };

  // Register numbers repeat from store to store, so each store is asked for its own lanes.
  const byStore = new Map();
  lanes.forEach((r) => byStore.set(r.store_id, [...(byStore.get(r.store_id) || []), r.register_id]));
  const query = {
    business_date: { $gte: from, $lte: to },
    checkout_seconds: { $gt: 0 },
    training_mode: { $ne: true },
    self_checkout: { $ne: true },
    $or: [...byStore].map(([store_id, ids]) => ({ store_id, register_id: { $in: ids } })),
  };
  const Transaction = base44.entities.Transaction;
  const [daily, byLane] = await Promise.all([
    Transaction.aggregate({ query, groupBy: ["business_date", "beta_register", "status"], sum: SUMS }),
    Transaction.aggregate({ query, groupBy: ["store_id", "register_id", "beta_register", "status"], sum: SUMS }),
  ]);
  return {
    ...shapeBetaPerformance({ dailyRows: daily.rows, laneRows: byLane.rows, lanes, from, to }),
    cashierLanes,
    // The server answers with at most 1,000 totals at a time.
    truncated: daily.truncated || byLane.truncated,
  };
}