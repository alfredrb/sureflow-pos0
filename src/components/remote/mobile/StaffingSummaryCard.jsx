import React from "react";
import { TONE } from "@/lib/remoteMobile";

// Coverage at a glance: two "N of M" figures and one line that says whether it is enough.
export default function StaffingSummaryCard({ title, stats, note, tone }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="font-heading text-base font-bold text-foreground">{title}</p>
      <div className="mt-3 grid grid-cols-2 gap-4">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-0.5 font-heading text-2xl font-bold leading-none tabular-nums text-foreground">
              {s.value} <span className="text-base font-semibold">of {s.of}</span>
            </p>
          </div>
        ))}
      </div>
      <p className={`mt-3 text-sm font-medium ${TONE[tone].text}`}>{note}</p>
    </div>
  );
}