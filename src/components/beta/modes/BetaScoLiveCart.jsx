import React from "react";

// What the customer has scanned so far on an overseen self-checkout lane.
export default function BetaScoLiveCart({ state }) {
  const items = state?.items || [];
  return (
    <div className="border-t border-border pt-3">
      <p className="flex justify-between text-sm text-muted-foreground">
        <span>Live cart</span><span>{items.length} line{items.length === 1 ? "" : "s"}</span>
      </p>
      {items.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">Nothing scanned</p>
      ) : (
        <>
          <div className="max-h-40 overflow-y-auto">
            {items.map((i, idx) => (
              <p key={idx} className="flex justify-between gap-3 py-1 text-sm text-foreground">
                <span className="truncate">{i.qty > 1 ? `${i.qty} x ` : ""}{i.name}</span>
                <span className="flex-shrink-0 tabular-nums">${(i.total || 0).toFixed(2)}</span>
              </p>
            ))}
          </div>
          <p className="flex justify-between border-t border-border pt-2 text-base font-semibold text-foreground">
            <span>Total</span><span className="tabular-nums">${(state?.total || 0).toFixed(2)}</span>
          </p>
        </>
      )}
    </div>
  );
}