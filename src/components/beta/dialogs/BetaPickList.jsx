import React from "react";

// Rows to pick from inside a beta pop-up: what each one is, its amount, and a line of
// detail underneath. Tapping a row picks it.
export default function BetaPickList({ heading, rows, empty, onPick }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-sm font-semibold text-foreground">{heading}</p>
      {rows.length === 0 ? (
        <p className="rounded-lg border border-border px-4 py-5 text-center text-base text-muted-foreground">{empty}</p>
      ) : (
        <div className="max-h-[32vh] space-y-2 overflow-y-auto">
          {rows.map(r => (
            <button
              key={r.id}
              type="button"
              onClick={() => onPick(r.item)}
              className="w-full rounded-lg border border-border px-4 py-3 text-left transition-colors hover:bg-muted active:bg-accent"
            >
              <span className="flex justify-between gap-4 text-base font-medium text-foreground">
                <span className="min-w-0 truncate font-mono">{r.title}</span>
                <span className="flex-shrink-0 tabular-nums">${Number(r.amount || 0).toFixed(2)}</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{r.detail}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}