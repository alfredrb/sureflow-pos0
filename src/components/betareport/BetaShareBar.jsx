import React from "react";
import { share, whole } from "@/lib/betaReport";

// How the sales in the chosen dates split between the two register screens.
export default function BetaShareBar({ standard, beta }) {
  const total = standard + beta;
  const betaWidth = total > 0 ? (beta / total) * 100 : 0;
  const standardWidth = total > 0 ? 100 - betaWidth : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <span>Standard register <span className="font-semibold text-foreground">{share(standard, total)}</span></span>
        <span>Beta register <span className="font-semibold text-brand">{share(beta, total)}</span></span>
      </div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="bg-foreground/30" style={{ width: `${standardWidth}%` }} />
        <div className="bg-brand" style={{ width: `${betaWidth}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{whole(total)} sales in these dates</p>
    </div>
  );
}