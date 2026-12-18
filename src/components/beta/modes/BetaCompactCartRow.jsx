import React from "react";
import { Minus, Plus, X, Pencil } from "lucide-react";

const round = "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-input hover:bg-muted";

// One line of the sale in progress, sized for the narrow sale column of a beta screen.
export default function BetaCompactCartRow({ item, onUpdateQty, onRemove, priceOverrideActive, onEditPrice }) {
  return (
    <div className="border-b border-border py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="truncate text-base text-foreground">{item.name}</p>
        <p className="flex-shrink-0 text-base font-medium tabular-nums text-foreground">${item.total.toFixed(2)}</p>
      </div>
      <div className="mt-1 flex items-center gap-2">
        {!item.serialized && (
          <button type="button" onClick={() => onUpdateQty(item.sku, -1)} aria-label="One fewer" className={`${round} text-foreground`}><Minus className="h-4 w-4" /></button>
        )}
        <span className="min-w-[1.5rem] text-center text-base text-foreground">{item.qty}</span>
        {!item.serialized && (
          <button type="button" onClick={() => onUpdateQty(item.sku, 1)} aria-label="One more" className={`${round} text-foreground`}><Plus className="h-4 w-4" /></button>
        )}
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">${item.price.toFixed(2)} each</span>
        {priceOverrideActive && (
          <button type="button" onClick={() => onEditPrice(item.sku)} aria-label="Change price" className={`${round} border-warning text-warning`}><Pencil className="h-4 w-4" /></button>
        )}
        <button type="button" onClick={() => onRemove(item.sku)} aria-label="Remove item" className={`${round} text-muted-foreground`}><X className="h-4 w-4" /></button>
      </div>
    </div>
  );
}