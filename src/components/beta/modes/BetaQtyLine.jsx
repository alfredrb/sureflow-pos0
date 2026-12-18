import React from "react";
import { Minus, Plus, X, ScanLine } from "lucide-react";

const round = "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-input hover:bg-muted";

// One line with a quantity on a beta screen: an item coming back without a receipt, or
// a replacement going out on an exchange. No stepper when the quantity cannot change here.
export default function BetaQtyLine({ name, detail, serialized, qty, onMinus, onPlus, total, onRemove }) {
  return (
    <div className="flex items-center gap-4 border-b border-border py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-lg text-foreground">
          <span className="truncate">{name}</span>
          {serialized && <ScanLine className="h-4 w-4 flex-shrink-0 text-brand" />}
        </p>
        <p className="truncate text-sm text-muted-foreground">{detail}</p>
      </div>
      {onMinus ? (
        <div className="flex w-32 flex-shrink-0 items-center justify-between">
          <button type="button" onClick={onMinus} aria-label="One fewer" className={`${round} text-foreground`}><Minus className="h-4 w-4" /></button>
          <span className="text-lg text-foreground">{qty}</span>
          <button type="button" onClick={onPlus} aria-label="One more" className={`${round} text-foreground`}><Plus className="h-4 w-4" /></button>
        </div>
      ) : (
        <span className="w-32 flex-shrink-0 text-center text-lg text-foreground">{qty}</span>
      )}
      <p className="w-24 flex-shrink-0 text-right text-lg font-medium tabular-nums text-foreground">${total}</p>
      <button type="button" onClick={onRemove} aria-label="Remove item" className={`${round} text-muted-foreground`}><X className="h-4 w-4" /></button>
    </div>
  );
}