import React from "react";
import { Package } from "lucide-react";

// What the cashier should know before ringing the item up.
const noteFor = (p) =>
  p.recalled ? "Recalled"
    : p.loss_blocked ? "Blocked from sale"
    : p.id_required === "18" || p.id_required === "21" ? `ID check ${p.id_required}+`
    : p.serialized ? "Serial number needed"
    : "";

// One product tile in the beta item lookup.
export default function BetaItemTile({ product, inCart, onAdd }) {
  const note = noteFor(product);
  const blocked = product.recalled || product.loss_blocked;
  return (
    <div className="relative flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center">
      {inCart > 0 && (
        <span className="absolute right-3 top-3 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground">{inCart} in sale</span>
      )}
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Package className="h-8 w-8" />
      </span>
      <p className="line-clamp-2 text-base leading-tight text-foreground">{product.name}</p>
      <p className="text-lg font-semibold tabular-nums text-foreground">${Number(product.price).toFixed(2)}</p>
      <p className="text-xs text-muted-foreground">
        Item {product.sku}{product.stock_qty != null ? ` · ${product.stock_qty} in stock` : ""}
      </p>
      <p className={`h-4 text-xs font-medium ${blocked ? "text-critical" : "text-warning"}`}>{note}</p>
      <button
        type="button"
        onClick={() => onAdd(product)}
        className="mt-1 h-11 w-full rounded-full bg-brand text-sm font-semibold text-brand-foreground hover:bg-brand/90 active:bg-brand/80"
      >
        Add to cart
      </button>
    </div>
  );
}