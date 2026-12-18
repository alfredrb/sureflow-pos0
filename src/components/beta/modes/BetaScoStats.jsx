import React from "react";

// Summary across the self-checkout lanes this register oversees.
export default function BetaScoStats({ lanes, states, pending }) {
  const inSale = lanes.filter(l => states[l.register_id]?.mode === "sale").length;
  const stats = [
    { label: "Lanes", value: lanes.length },
    { label: "In sale", value: inSale },
    { label: "Idle", value: Math.max(0, lanes.length - inSale) },
    { label: "Need help", value: pending, alert: pending > 0 },
  ];
  return (
    <div className="grid flex-shrink-0 grid-cols-4 gap-4">
      {stats.map(s => (
        <div key={s.label} className={`rounded-xl border p-4 ${s.alert ? "border-warning bg-warning text-warning-foreground" : "border-border bg-card text-foreground"}`}>
          <p className={`text-sm ${s.alert ? "" : "text-muted-foreground"}`}>{s.label}</p>
          <p className="text-3xl font-semibold tabular-nums">{s.value}</p>
        </div>
      ))}
    </div>
  );
}