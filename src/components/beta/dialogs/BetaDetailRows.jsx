import React from "react";

// Label and value lines inside a beta pop-up.
export default function BetaDetailRows({ rows }) {
  return (
    <div className="mt-5 divide-y divide-border rounded-lg border border-border">
      {rows.filter(r => r.value !== undefined && r.value !== null && r.value !== "").map(r => (
        <p key={r.label} className="flex justify-between gap-4 px-4 py-3 text-base">
          <span className="flex-shrink-0 text-muted-foreground">{r.label}</span>
          <span className="min-w-0 break-words text-right font-medium text-foreground">{r.value}</span>
        </p>
      ))}
    </div>
  );
}