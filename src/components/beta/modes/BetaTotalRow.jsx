import React from "react";

// One line of the totals column on a beta screen.
export default function BetaTotalRow({ label, value, strong }) {
  return (
    <div className={`flex justify-between gap-3 border-b border-border py-2 text-foreground ${strong ? "text-xl font-bold" : "text-base"}`}>
      <span className="flex-shrink-0">{label}</span>
      <span className="min-w-0 truncate tabular-nums">{value}</span>
    </div>
  );
}