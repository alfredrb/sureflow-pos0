import React from "react";
import { share, whole } from "@/lib/betaReport";

function Cell({ count, of, edge }) {
  return (
    <td className={`py-3 text-right ${edge ? "px-5" : "px-4"}`}>
      <p className="font-semibold text-foreground">{whole(count)}</p>
      {count > 0 ? <p className="text-xs text-muted-foreground">{share(count, of)}</p> : null}
    </td>
  );
}

// How completed sales were paid on each screen, by the main tender on the sale.
export default function BetaPaymentMix({ payments, standardSales, betaSales }) {
  if (payments.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-3.5">
        <p className="text-sm font-semibold text-foreground">How sales were paid</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Completed sales by main tender, with the share on each screen.</p>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-5 py-3 text-left font-medium">Tender</th>
            <th className="px-4 py-3 text-right font-medium">Standard register</th>
            <th className="px-5 py-3 text-right font-medium text-brand">Beta register</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {payments.map((p) => (
            <tr key={p.method}>
              <td className="px-5 py-3 capitalize text-foreground">{p.method.replace("_", " ")}</td>
              <Cell count={p.standard} of={standardSales} />
              <Cell count={p.beta} of={betaSales} edge />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}