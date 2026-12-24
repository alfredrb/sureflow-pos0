import { base44 } from "@/api/data";

// The numbers behind Admin > Associate Discount. A sale carries the discount it gave,
// and a return or exchange carries what came back as a negative amount, so the server
// totals the month and the report never loads the sales themselves.

const AMOUNT = "associate_discount_amount";
const SUM = `sum_${AMOUNT}`;
const num = (v) => Number(v) || 0;
const cents = (n) => Math.round(n * 100) / 100;

// What the settings read as before HQ has saved them.
export const DEFAULT_POLICY = { enabled: false, rate: 10, monthly_cap: 0, waiting_days: 0 };

// The chain has one policy record, the oldest. Nothing is on file until HQ saves the
// settings for the first time.
export const loadPolicy = async () => (await base44.entities.AssociateDiscountPolicy.list("created_date", 1))[0] || null;

// Every record that counts toward the month for the stores in view. Voided sales do not.
const inView = (month, access) => ({
  associate_discount_month: month,
  status: { $ne: "voided" },
  ...(access && access.storeScope !== "all" ? { store_id: { $in: access.storeScope || [] } } : {}),
});

// The sales the discount was given on, without the returns that gave some back.
export const usesQuery = (month, access) => ({ ...inView(month, access), [AMOUNT]: { $gt: 0 } });

// month is YYYY-MM.
export async function loadAssociateReport({ month, access }) {
  const { Transaction } = base44.entities;
  const [net, stores, pairs] = await Promise.all([
    Transaction.aggregate({ query: inView(month, access), groupBy: ["associate_operator_id", "associate_name"], sum: [AMOUNT] }),
    Transaction.aggregate({ query: inView(month, access), groupBy: ["store_id"], sum: [AMOUNT] }),
    Transaction.aggregate({
      query: usesQuery(month, access),
      groupBy: ["operator_id", "operator_name", "associate_operator_id", "associate_name"], sum: [AMOUNT],
    }),
  ]);

  // One line per associate, whatever name their sales carry.
  const byId = new Map();
  const lineOf = (row) => {
    const id = row.associate_operator_id || "";
    if (!byId.has(id)) byId.set(id, { id, name: row.associate_name || id || "Not recorded", sales: 0, given: 0, net: 0 });
    return byId.get(id);
  };
  for (const row of net.rows) lineOf(row).net += num(row[SUM]);
  for (const row of pairs.rows) {
    const line = lineOf(row);
    line.sales += row.count || 0;
    line.given += num(row[SUM]);
  }
  const associates = [...byId.values()]
    .map((a) => ({ ...a, given: cents(a.given), net: cents(a.net), returned: cents(Math.max(0, a.given - a.net)) }))
    .sort((a, b) => b.net - a.net);

  return {
    associates,
    stores: stores.rows.map((r) => ({ store_id: r.store_id || "", net: cents(num(r[SUM])) })).sort((a, b) => b.net - a.net),
    pairs: pairs.rows.map((r) => ({
      key: [r.operator_id, r.operator_name, r.associate_operator_id, r.associate_name].join("|"),
      cashier: r.operator_name || r.operator_id || "Not recorded", cashierId: r.operator_id || "",
      associate: r.associate_name || r.associate_operator_id || "Not recorded", associateId: r.associate_operator_id || "",
      sales: r.count || 0, given: cents(num(r[SUM])),
    })).sort((a, b) => b.sales - a.sales),
    totals: {
      net: cents(associates.reduce((s, a) => s + a.net, 0)),
      sales: associates.reduce((s, a) => s + a.sales, 0),
      associates: associates.filter((a) => a.sales > 0).length,
    },
    // The server answers with at most 1,000 totals at a time.
    truncated: !!(net.truncated || stores.truncated || pairs.truncated),
  };
}