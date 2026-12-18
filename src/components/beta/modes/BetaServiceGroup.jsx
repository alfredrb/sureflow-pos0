import React from "react";
import { csIcon } from "@/lib/csIcons";

// One group of customer service actions on the beta register.
export default function BetaServiceGroup({ card, onAction }) {
  const Icon = csIcon(card.icon);
  return (
    <section>
      <h2 className="flex items-center gap-2 pb-3 text-lg font-semibold text-foreground">
        <Icon className="h-5 w-5 text-brand" /> {card.label}
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {card.actions.map(a => (
          <button
            key={a.id}
            type="button"
            onClick={() => onAction(a.id)}
            className="flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-lg border border-brand/50 p-3 text-center text-brand hover:bg-brand/5 active:bg-brand/10"
          >
            <span className="text-sm font-semibold leading-tight">{a.label}</span>
            {a.requiresManager && <span className="text-xs text-muted-foreground">Manager approval</span>}
          </button>
        ))}
      </div>
    </section>
  );
}