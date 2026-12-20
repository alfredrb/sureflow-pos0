import { whole } from "@/lib/betaReport";

// The measures the productivity and beta performance reports share, worked out from the
// totals the server returns for a group of timed sales.

export const blankTotals = () => ({ sales: 0, scans: 0, checkout: 0, tender: 0, wait: 0, revenue: 0 });

// Adds one server row (a count with its sums) to a group's totals.
export function addRow(totals, row) {
  totals.sales += row.count || 0;
  totals.scans += Number(row.sum_item_count) || 0;
  totals.checkout += Number(row.sum_checkout_seconds) || 0;
  totals.tender += Number(row.sum_tender_seconds) || 0;
  totals.wait += Number(row.sum_wait_seconds) || 0;
  totals.revenue += Number(row.sum_total) || 0;
  return totals;
}

const per = (amount, of) => (of > 0 ? amount / of : null);

// Time on the register is the time spent on sales plus the time the lane stood free
// before each of them, so it runs from opening the register screen to the last sale.
export function measures(t) {
  const onRegister = t.checkout + t.wait;
  return {
    onRegister,
    scansPerHour: per(t.scans, onRegister / 3600),
    salesPerHour: per(t.sales, onRegister / 3600),
    checkoutSeconds: per(t.checkout, t.sales),
    // Scanning is the part of a sale before payment was opened.
    scansPerMinute: per(t.scans, (t.checkout - t.tender) / 60),
    itemsPerSale: per(t.scans, t.sales),
    tenderSeconds: per(t.tender, t.sales),
  };
}

export const rate = (v, digits = 1) =>
  (v == null ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }));

// Seconds as minutes and seconds: 65 reads 1:05.
export const clock = (seconds) => {
  if (seconds == null) return "—";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// A long stretch of seconds as hours and minutes.
export const duration = (seconds) => {
  if (!seconds) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

// The columns a productivity table shows for a group that carries totals and measures.
export const MEASURE_COLUMNS = [
  { key: "sales", label: "Sales", cell: (g) => whole(g.totals.sales) },
  { key: "scans", label: "Scans", cell: (g) => whole(g.totals.scans) },
  { key: "time", label: "On register", cell: (g) => duration(g.onRegister) },
  { key: "scansPerHour", label: "Scans / hour", cell: (g) => rate(g.scansPerHour, 0), strong: true },
  { key: "salesPerHour", label: "Trans. / hour", cell: (g) => rate(g.salesPerHour) },
  { key: "checkout", label: "Checkout speed", cell: (g) => clock(g.checkoutSeconds) },
  { key: "scansPerMinute", label: "Scans / minute", cell: (g) => rate(g.scansPerMinute) },
];