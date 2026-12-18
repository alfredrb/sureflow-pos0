import React from "react";
import { Minus, Plus, X, Pencil, ScanLine } from "lucide-react";

const round = "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-input hover:bg-muted";

// One line of the sale on the beta register.
export default function BetaCartRow({ item, onUpdateQty, onRemove, priceOverrideActive, onEditPrice }) {
  const marked = !!item.discount_type && item.original_price != null;
  return (
    <div className="flex items-center gap-4 border-b border-border py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-lg text-foreground">
          <span className="truncate">{item.name}</span>
          {item.serialized && <ScanLine className="h-4 w-4 flex-shrink-0 text-brand" />}
        </p>
        <p className="text-sm text-muted-foreground">
          {marked && <span className="mr-2 line-through">${Number(item.original_price).toFixed(2)}</span>}
          ${item.price.toFixed(2)} each
          {marked && (
            <span className="ml-2 font-medium text-success">
              {String(item.discount_type).replace("_", " ")}{item.discount_percentage ? ` -${item.discount_percentage}%` : ""}
            </span>
          )}
        </p>
      </div>
      {item.serialized ? (
        <span className="w-32 text-center text-lg">{item.qty}</span>
      ) : (
        <div className="flex w-32 items-center justify-between">
          <button type="button" onClick={() => onUpdateQty(item.sku, -1)} aria-label="One fewer" className={`${round} text-foreground`}><Minus className="h-4 w-4" /></button>
          <span className="text-lg text-foreground">{item.qty}</span>
          <button type="button" onClick={() => onUpdateQty(item.sku, 1)} aria-label="One more" className={`${round} text-foreground`}><Plus className="h-4 w-4" /></button>
        </div>
      )}
      <p className="w-24 flex-shrink-0 text-right text-lg font-medium tabular-nums text-foreground">${item.total.toFixed(2)}</p>
      {priceOverrideActive && (
        <button type="button" onClick={() => onEditPrice(item.sku)} aria-label="Change price" className={`${round} border-warning text-warning`}><Pencil className="h-4 w-4" /></button>
      )}
      <button type="button" onClick={() => onRemove(item.sku)} aria-label="Remove item" className={`${round} text-muted-foreground`}><X className="h-4 w-4" /></button>
    </div>
  );
}