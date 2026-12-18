import React, { useEffect, useRef } from "react";
import { ShoppingCart, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import BetaCartRow from "@/components/beta/BetaCartRow";

const ART = "https://media.base44.com/images/public/6a42d5b340732607e237e3b7/ff1f4cd02d4e556b5a741b15769c6eee_generated_image.png";

const Total = ({ label, value, strong }) => (
  <div className={`flex justify-between border-b border-border py-2 text-foreground ${strong ? "text-xl font-bold" : "text-base"}`}>
    <span>{label}</span><span className="tabular-nums">{value}</span>
  </div>
);

// The sale itself: the items rung up, the running totals and the Pay button.
export default function BetaCheckout({ lane }) {
  const { cart, subtotal, tax, amountDue, loyaltyAppliedAmount, lastScanItem } = lane;
  const units = cart.reduce((s, i) => s + i.qty, 0);
  const firstName = (lane.operator?.full_name || "").split(" ")[0].toUpperCase();
  const endRef = useRef(null);

  // The item just rung up stays in view on a long sale.
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [cart.length]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="grid flex-1 grid-cols-1 gap-8 overflow-hidden p-6 md:grid-cols-[1fr_18rem]">
        <div className="flex min-h-0 flex-col">
          {cart.length === 0 ? (
            <>
              <h1 className="font-heading text-2xl text-brand">Hello {firstName}!</h1>
              <p className="mt-3 text-lg text-foreground">Scan some items to get started</p>
              <img src={ART} alt="Shopping cart" className="mx-auto mt-4 min-h-0 flex-1 object-contain" />
            </>
          ) : (
            <div className="flex-1 overflow-y-auto pr-2">
              {cart.map(item => (
                <BetaCartRow
                  key={item.sku}
                  item={item}
                  onUpdateQty={lane.updateQty}
                  onRemove={lane.removeFromCart}
                  priceOverrideActive={lane.priceOverrideActive}
                  onEditPrice={lane.openPriceEdit}
                />
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>
        <div>
          <Total label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
          <Total label="Tax" value={`$${tax.toFixed(2)}`} />
          {loyaltyAppliedAmount > 0 && <Total label="Rewards" value={`-$${loyaltyAppliedAmount.toFixed(2)}`} />}
          <Total label="Total" value={`$${amountDue.toFixed(2)}`} strong />
          {lane.priceOverrideActive && (
            <p className="mt-4 rounded-md bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
              Price override is on. Tap the pencil on an item to change its price.
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-shrink-0 items-center justify-between gap-4 border-t border-border px-6 py-4">
        <Button
          variant="outline"
          disabled={cart.length === 0}
          onClick={() => lane.runAction("void_transaction", "Cancel sale")}
          className="h-12 flex-shrink-0 rounded-full px-6 text-base"
        >
          Cancel sale
        </Button>
        {lastScanItem && (
          <button type="button" onClick={lane.undoScan} className="flex h-12 min-w-0 items-center gap-2 rounded-full border border-input px-5 text-sm text-foreground hover:bg-muted">
            <Undo2 className="h-4 w-4 flex-shrink-0" /> <span className="truncate">Undo {lastScanItem.name}</span>
          </button>
        )}
        <div className="flex flex-shrink-0 items-center gap-4">
          <span className="flex items-center gap-2 text-base text-muted-foreground"><ShoppingCart className="h-5 w-5" /> ({units})</span>
          <Button
            disabled={cart.length === 0}
            onClick={lane.pay}
            className="h-14 rounded-full bg-brand px-10 text-xl font-semibold text-brand-foreground hover:bg-brand/90"
          >
            Pay ${amountDue.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
}