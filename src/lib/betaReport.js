import { base44 } from "@/api/data";
import { listAll } from "@/lib/listAll";
import { scopeRecords } from "@/lib/recordScope";
import { storeToday } from "@/lib/storeDate";

// The numbers behind Admin > Beta Register Report: what was rung on the beta register
// screen next to the standard register. The server totals the sales per lane, so the
// report never loads individual sales.

const BY = ["store_id", "register_id", "beta_register"];
const blank = () => ({ sales: 0, revenue: 0, voided: 0, returns: 0, returned: 0, exchanges: 0 });
const sideOf = (row) => (row.beta_register === true ? "beta" : "standard");

// First date of a range covering the last N days, today included.
export const daysBack = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  return storeToday(d);
};

export const money = (v) => (Number(v) || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const whole = (v) => (Number(v) || 0).toLocaleString("en-US");
export const share = (part, of) => (of > 0 ? `${((part / of) * 100).toFixed(1)}%` : "—");
// Everything one screen did in the dates: nothing here means it was not used.
export const activity = (s) => s.sales + s.voided + s.returns + s.exchanges;

// Turns the server's per-lane totals into the two sides of the report.
export function shapeBetaReport({ statusRows, returnRows, paymentRows, registers, access }) {
  const byId = new Map(registers.map((r) => [r.register_id, r]));
  const totals = { standard: blank(), beta: blank() };
  const lanes = new Map();
  const payments = {};
  // Each row is one lane's total and carries its store and register, so the rows are
  // scoped to the admin's stores exactly as the sales themselves are.
  const scoped = (rows) => scopeRecords(access, registers, rows);
  const add = (row, apply) => {
    const id = row.register_id || "";
    if (!lanes.has(id)) {
      const register = byId.get(id) || null;
      lanes.set(id, { register_id: id, register, store_id: register?.store_id || row.store_id || "", standard: blank(), beta: blank() });
    }
    apply(totals[sideOf(row)]);
    apply(lanes.get(id)[sideOf(row)]);
  };

  // Sales and revenue mean what they mean on Transactions: completed records.
  for (const row of scoped(statusRows)) {
    if (row.status === "completed") add(row, (s) => { s.sales += row.count; s.revenue += Number(row.sum_total) || 0; });
    else if (row.status === "voided") add(row, (s) => { s.voided += row.count; });
  }
  for (const row of scoped(returnRows)) {
    if (row.refund_type === "exchange") add(row, (s) => { s.exchanges += row.count; });
    else add(row, (s) => { s.returns += row.count; s.returned += Math.abs(Number(row.sum_total) || 0); });
  }
  for (const row of scoped(paymentRows)) {
    const method = row.payment_method || "other";
    payments[method] = payments[method] || { method, standard: 0, beta: 0 };
    payments[method][sideOf(row)] += row.count;
  }

  return {
    totals,
    lanes: [...lanes.values()]
      .filter((l) => l.standard.sales + l.beta.sales > 0)
      .sort((a, b) => a.register_id.localeCompare(b.register_id, undefined, { numeric: true })),
    payments: Object.values(payments).sort((a, b) => b.standard + b.beta - (a.standard + a.beta)),
  };
}

// from and to are the admin's own calendar dates (YYYY-MM-DD), both included.
export async function loadBetaReport({ from, to, access }) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  end.setDate(end.getDate() + 1);
  const stores = access && access.storeScope !== "all" ? access.storeScope || [] : null;
  const query = {
    created_date: { $gte: start.toISOString(), $lt: end.toISOString() },
    training_mode: { $ne: true },
    self_checkout: { $ne: true },
    // A store view asks only for that store's totals, plus sales that carry no store
    // and are placed by their lane when the rows are scoped.
    ...(stores ? { $or: [{ store_id: { $in: stores } }, { store_id: null }] } : {}),
  };
  const Transaction = base44.entities.Transaction;
  const [registers, status, returns, payment] = await Promise.all([
    listAll(base44.entities.Register),
    Transaction.aggregate({ query, groupBy: [...BY, "status"], sum: ["total"] }),
    // A return or exchange slip. The original sale keeps its own record, which is the
    // one holding the returned quantities, so it is not counted a second time here.
    Transaction.aggregate({
      query: { ...query, refunded_qty: null, refund_type: { $in: ["partial", "total", "exchange"] } },
      groupBy: [...BY, "refund_type"], sum: ["total"],
    }),
    Transaction.aggregate({ query: { ...query, status: "completed" }, groupBy: [...BY, "payment_method"] }),
  ]);
  return {
    ...shapeBetaReport({ statusRows: status.rows, returnRows: returns.rows, paymentRows: payment.rows, registers, access }),
    // The server answers with at most 1,000 lane totals at a time.
    truncated: status.truncated || returns.truncated || payment.truncated,
  };
}