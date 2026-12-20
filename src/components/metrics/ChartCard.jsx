import React from "react";

// The frame around a chart. When there is nothing to draw it says so instead.
export default function ChartCard({ title, caption, empty, children }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{caption}</p>
      <div className="mt-4">
        {empty ? <p className="py-20 text-center text-sm text-muted-foreground">{empty}</p> : children}
      </div>
    </div>
  );
}