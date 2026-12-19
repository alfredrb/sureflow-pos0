import React from "react";
import { money, share, whole } from "@/lib/betaReport";
import BetaShareBar from "@/components/betareport/BetaShareBar";

const ROWS = [
  { label: "Sales", value: (s) => whole(s.sales), sub: (s, all) => (all > 0 ? `${share(s.sales, all)} of sales` : "") },
  { label: "Revenue", value: (s) => money(s.revenue) },
  { label: "Average sale", value: (s) => (s.sales > 0 ? money(s.revenue / s.sales) : "—") },
  { label: "Voided sales", value: (s) => whole(s.voided), sub: (s) => (s.voided > 0 ? `${share(s.voided, s.sales + s.voided)} of sales rung` : "") },
  { label: "Returns", value: (s) => whole(s.returns), sub: (s) => (s.returns > 0 ? `${money(s.returned)} given back` : "") },
  { label: "Exchanges", value: (s) => whole(s.exchanges) },
];

function Cell({ row, side, allSales, edge }) {
  const sub = row.sub?.(side, allSales);
  return (
    <td className={`py-3 text-right ${edge ? "px-5" : "px-4"}`}>
      <p className="font-semibold text-foreground">{row.value(side)}</p>
      {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
    </td>
  );
}

// Standard register and beta register side by side for the chosen dates.
export default function BetaComparisonCard({ standard, beta }) {
  const allSales = standard.sales + beta.sales;
  const betaIdle = beta.sales + beta.voided + beta.returns + beta.exchanges === 0;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-4">
        <BetaShareBar standard={standard.sales} beta={beta.sales} />
        {betaIdle && <p className="mt-3 text-sm text-muted-foreground">Nothing was rung on the beta register in these dates.</p>}
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-5 py-3 text-left font-medium">Measure</th>
            <th className="px-4 py-3 text-right font-medium">Standard register</th>
            <th className="px-5 py-3 text-right font-medium text-brand">Beta register</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {ROWS.map((row) => (
            <tr key={row.label}>
              <td className="px-5 py-3 text-foreground">{row.label}</td>
              <Cell row={row} side={standard} allSales={allSales} />
              <Cell row={row} side={beta} allSales={allSales} edge />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}