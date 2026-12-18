import React from "react";
import { Award, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import BetaCompactCartRow from "@/components/beta/modes/BetaCompactCartRow";
import BetaTotalRow from "@/components/beta/modes/BetaTotalRow";

// The sale in progress beside the customer service desk: its lines, totals and Pay.
export default function BetaSaleColumn({ lane }) {
  const { cart, subtotal, tax, amountDue, loyaltyAppliedAmount } = lane;
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex flex-shrink-0 items-center justify-between gap-3 pb-2">
        <h2 className="text-lg font-semibold text-foreground">Current sale</h2>
        <button
          type="button"
          onClick={() => lane.setLoyaltyLookupOpen(true)}
          className="flex h-10 items-center gap-2 rounded-full border border-input px-4 text-sm text-foreground hover:bg-muted"
        >
          <Award className="h-4 w-4" /> Loyalty
        </button>
      </div>
      {lane.priceOverrideActive && (
        <p className="mb-2 flex-shrink-0 rounded-md bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Price override is on. Tap the pencil on an item to change its price.
        </p>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {cart.length === 0 ? (
          <p className="flex items-center gap-2 py-6 text-base text-muted-foreground"><ShoppingCart className="h-5 w-5" /> Nothing rung up</p>
        ) : cart.map(item => (
          <BetaCompactCartRow
            key={item.sku}
            item={item}
            onUpdateQty={lane.updateQty}
            onRemove={lane.removeFromCart}
            priceOverrideActive={lane.priceOverrideActive}
            onEditPrice={lane.openPriceEdit}
          />
        ))}
      </div>
      <div className="flex-shrink-0 pt-2">
        <BetaTotalRow label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
        <BetaTotalRow label="Tax" value={`$${tax.toFixed(2)}`} />
        {loyaltyAppliedAmount > 0 && <BetaTotalRow label="Rewards" value={`-$${loyaltyAppliedAmount.toFixed(2)}`} />}
        <BetaTotalRow label="Total" value={`$${amountDue.toFixed(2)}`} strong />
        <Button
          disabled={cart.length === 0}
          onClick={lane.pay}
          className="mt-4 h-14 w-full rounded-full bg-brand text-xl font-semibold text-brand-foreground hover:bg-brand/90"
        >
          Pay ${amountDue.toFixed(2)}
        </Button>
      </div>
    </div>
  );
}