import React from "react";

const TILES = [
  { key: "total", label: "Assigned", cls: "text-foreground" },
  { key: "completed", label: "Completed", cls: "text-success" },
  { key: "due", label: "Due", cls: "text-warning" },
  { key: "overdue", label: "Overdue", cls: "text-critical" },
];

// Where every assignment in view stands: one per course and assigned associate.
export default function TrainingStatTiles({ counts }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TILES.map((t) => (
        <div key={t.key} className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t.label}</p>
          <p className={`mt-1 font-heading text-3xl font-bold tabular-nums ${t.cls}`}>{counts[t.key]}</p>
        </div>
      ))}
    </div>
  );
}