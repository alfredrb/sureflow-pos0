import React from "react";

// One amount the operator has to read at a glance, such as the change to hand back.
export default function BetaAmountBlock({ label, amount }) {
  return (
    <p className="mt-5 rounded-lg border border-border p-5">
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="mt-1 block text-4xl font-bold tabular-nums">${Number(amount || 0).toFixed(2)}</span>
    </p>
  );
}