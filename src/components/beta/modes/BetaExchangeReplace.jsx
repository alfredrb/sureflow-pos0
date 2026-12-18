import React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import BetaQtyLine from "@/components/beta/modes/BetaQtyLine";

// Picking the replacement items on the beta Exchange screen.
export default function BetaExchangeReplace({ flow }) {
  return (
    <>
      <div className="relative flex-shrink-0">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={flow.itemSearch}
          onChange={e => flow.setItemSearch(e.target.value)}
          placeholder="Search for the replacement item"
          data-softkeyboard=""
          className="h-14 rounded-full border-2 border-brand pl-12 text-lg md:text-lg"
        />
      </div>
      <div className="flex-1 overflow-y-auto pr-2">
        {flow.replaceCart.map(i => (
          <BetaQtyLine
            key={i.serial_numbers?.[0] || i.sku}
            name={i.name}
            serialized={i.serialized}
            detail={`$${i.price.toFixed(2)} each${i.serial_numbers?.[0] ? ` · SN ${i.serial_numbers[0]}` : ""}`}
            qty={i.qty}
            total={i.total.toFixed(2)}
            onRemove={() => flow.removeReplace(i.serial_numbers?.[0] || i.sku)}
          />
        ))}
        <p className="pb-1 pt-4 text-sm font-semibold text-muted-foreground">Tap an item to add it. Tap it again for one more.</p>
        {flow.filteredProducts.slice(0, 20).map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => flow.addReplace(p)}
            className="flex h-14 w-full items-center justify-between gap-3 border-b border-border text-left hover:bg-muted"
          >
            <span className="min-w-0">
              <span className="block truncate text-base text-foreground">{p.name}</span>
              <span className="block text-xs text-muted-foreground">Item {p.sku}</span>
            </span>
            <span className="flex-shrink-0 text-base font-medium tabular-nums text-foreground">${p.price.toFixed(2)}</span>
          </button>
        ))}
      </div>
    </>
  );
}