import { base44 } from "@/api/data";
import { storeToday } from "@/lib/storeDate";
import { addRow, blankTotals, measures } from "@/lib/laneMetrics";
import { SCO_REASONS } from "@/lib/scoAssist";

// The numbers behind Admin > Associate Productivity. The server totals the month per
// associate and per kind of self-checkout alert, so the report never loads the sales or
// the alerts themselves.

const SALE_SUMS = ["item_count", "checkout_seconds", "tender_seconds", "wait_seconds", "total"];
// The server groups by four fields at most.
const ALERT_BY = ["status", "reason", "attendant_operator_id", "attendant_name"];
// An alert an attendant cleared: approved into the sale, or released without the item.
const HANDLED = ["approved", "released"];

const pad = (n) => String(n).padStart(2, "0");
export const currentMonth = () => storeToday().slice(0, 7);
export const shiftMonth = (month, by) => {
  const [year, m] = month.split("-").map(Number);
  const d = new Date(year, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const monthLabel = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

const withMeasures = (group) => ({ ...group, ...measures(group.totals) });
// Fastest scanner first. A group with no time on the register goes last.
const ranked = (groups) => groups.map(withMeasures).sort((a, b) => (b.scansPerHour ?? -1) - (a.scansPerHour ?? -1));
const groupOf = (map, key, make) => {
  if (!map.has(key)) map.set(key, make());
  return map.get(key);
};

// Turns the server's totals per store and associate into the tables of the report.
export function shapeSales(rows) {
  const totals = blankTotals();
  const associates = new Map();
  const stores = new Map();
  for (const row of rows) {
    const store = row.store_id || "";
    const id = row.operator_id || "";
    addRow(totals, row);
    addRow(groupOf(stores, store, () => ({ store_id: store, totals: blankTotals() })).totals, row);
    addRow(groupOf(associates, `${store}|${id}`, () => ({
      key: `${store}|${id}`, store_id: store, operator_id: id, name: row.operator_name || id || "Not recorded", totals: blankTotals(),
    })).totals, row);
  }
  return { overall: withMeasures({ totals }), associates: ranked([...associates.values()]), stores: ranked([...stores.values()]) };
}

// allRows counts every alert of the month. timedRows are the ones with a time on them,
// and viaRows the timed, cleared ones by where the attendant cleared them.
export function shapeAlerts({ allRows, timedRows, viaRows, scoSales }) {
  const all = { handled: 0, withdrawn: 0, waiting: 0, timed: 0, seconds: 0, longest: 0 };
  const reasons = new Map();
  const attendants = new Map();
  const blank = () => ({ handled: 0, withdrawn: 0, timed: 0, seconds: 0, longest: 0 });
  const reasonOf = (row) => groupOf(reasons, row.reason || "other", () => ({
    // The short form of the lane's own wording: what happened, without what to do about it.
    reason: row.reason || "other", label: (SCO_REASONS[row.reason] || row.reason || "Assistance needed").split(" — ")[0], ...blank(),
  }));
  const attendantOf = (row) => groupOf(attendants, row.attendant_operator_id || "", () => ({
    id: row.attendant_operator_id || "", name: row.attendant_name || row.attendant_operator_id || "Not recorded", ...blank(),
  }));

  for (const row of allRows) {
    const n = row.count || 0;
    if (HANDLED.includes(row.status)) [all, reasonOf(row), attendantOf(row)].forEach((g) => { g.handled += n; });
    else if (row.status === "cancelled") [all, reasonOf(row)].forEach((g) => { g.withdrawn += n; });
    else all.waiting += n;
  }
  for (const row of timedRows) {
    if (!HANDLED.includes(row.status)) continue;
    [all, reasonOf(row), attendantOf(row)].forEach((g) => {
      g.timed += row.count || 0;
      g.seconds += Number(row.sum_response_seconds) || 0;
      g.longest = Math.max(g.longest, Number(row.max_response_seconds) || 0);
    });
  }

  const averaged = (g) => ({ ...g, average: g.timed > 0 ? g.seconds / g.timed : null });
  const busiest = (map) => [...map.values()].map(averaged).sort((a, b) => b.handled - a.handled);
  const channel = (via) => {
    const row = viaRows.find((r) => r.resolved_via === via);
    return { count: row?.count || 0, average: row?.count ? (Number(row.sum_response_seconds) || 0) / row.count : null };
  };
  return {
    ...averaged(all),
    scoSales,
    per100: scoSales > 0 ? (all.handled / scoSales) * 100 : null,
    atLane: channel("lane"),
    remote: channel("remote"),
    reasons: busiest(reasons).filter((r) => r.handled + r.withdrawn > 0),
    attendants: busiest(attendants).filter((a) => a.handled > 0),
  };
}

// month is YYYY-MM.
export async function loadProductivity({ month, access }) {
  const [year, m] = month.split("-").map(Number);
  const stores = access && access.storeScope !== "all" ? access.storeScope || [] : null;
  const inStores = stores ? { store_id: { $in: stores } } : {};
  // A sale carries its lane's own date. An alert has only the time it was raised, so its
  // month is the month on this admin's own calendar.
  const sold = {
    business_date: { $gte: `${month}-01`, $lte: `${month}-${pad(new Date(year, m, 0).getDate())}` },
    training_mode: { $ne: true },
    ...inStores,
  };
  const raised = {
    created_date: { $gte: new Date(year, m - 1, 1).toISOString(), $lt: new Date(year, m, 1).toISOString() },
    ...inStores,
  };
  const timedAlerts = { ...raised, response_seconds: { $gt: 0 } };
  const { Transaction, SCOAssistanceRequest } = base44.entities;
  const [sales, allAlerts, timed, via, scoSales] = await Promise.all([
    Transaction.aggregate({
      query: { ...sold, self_checkout: { $ne: true }, checkout_seconds: { $gt: 0 } },
      groupBy: ["store_id", "operator_id", "operator_name"], sum: SALE_SUMS,
    }),
    SCOAssistanceRequest.aggregate({ query: raised, groupBy: ALERT_BY }),
    SCOAssistanceRequest.aggregate({ query: timedAlerts, groupBy: ALERT_BY, sum: ["response_seconds"], max: ["response_seconds"] }),
    SCOAssistanceRequest.aggregate({ query: { ...timedAlerts, status: { $in: HANDLED } }, groupBy: ["resolved_via"], sum: ["response_seconds"] }),
    Transaction.count({ ...sold, self_checkout: true }),
  ]);
  return {
    ...shapeSales(sales.rows),
    alerts: shapeAlerts({ allRows: allAlerts.rows, timedRows: timed.rows, viaRows: via.rows, scoSales }),
    // The server answers with at most 1,000 totals at a time.
    truncated: sales.truncated || allAlerts.truncated || timed.truncated,
  };
}