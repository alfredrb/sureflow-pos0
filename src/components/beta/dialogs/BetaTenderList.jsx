import React from "react";
import { X } from "lucide-react";
import { tenderLabel } from "@/lib/tenderSplit";

// Tenders already applied to the sale, newest last. Each can be taken back off until
// the sale is completed.
export default function BetaTenderList({ tenders, onRemove }) {
  if (!tenders.length) return null;
  return (
    <div className="mt-5 divide-y divide-border rounded-lg border border-border">
      {tenders.map((t, i) => (
        <p key={i} className="flex items-center justify-between gap-3 py-1 pl-4 pr-1 text-base">
          <span className="text-muted-foreground">{tenderLabel(t.method)}</span>
          <span className="flex items-center gap-1">
            <span className="font-medium tabular-nums">${Number(t.amount).toFixed(2)}</span>
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={`Remove ${tenderLabel(t.method)} tender`}
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-critical"
            >
              <X className="h-5 w-5" />
            </button>
          </span>
        </p>
      ))}
    </div>
  );
}