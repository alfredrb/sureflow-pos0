import React from "react";
import { Clock } from "lucide-react";
import useCsDesk from "@/hooks/useCsDesk";
import { findAction } from "@/lib/csServiceCards";
import CSServiceDialogs from "@/components/cs/CSServiceDialogs";
import BetaServiceGroup from "@/components/beta/modes/BetaServiceGroup";
import BetaSaleColumn from "@/components/beta/modes/BetaSaleColumn";
import BetaNoReceiptReturn from "@/components/beta/modes/BetaNoReceiptReturn";

// Customer service on the beta register: the same service actions and pop-ups as the
// standard desk (useCsDesk, CSServiceDialogs), beside the sale in progress.
export default function BetaCustomerService({ lane }) {
  const { cards, recent, active, run, close } = useCsDesk();
  const recentActions = recent.map(findAction).filter(Boolean);

  // A no-receipt return takes over the screen until the cashier backs out.
  if (active === "ret_no_receipt") {
    return (
      <BetaNoReceiptReturn
        mode="no_receipt"
        lane={lane}
        backLabel="Back to customer service"
        onBack={() => { lane.setSidePreview(null); close(); }}
      />
    );
  }

  return (
    <>
      <div className="grid flex-1 grid-cols-1 gap-8 overflow-hidden p-6 md:grid-cols-[1fr_20rem]">
        <div className="flex min-h-0 flex-col gap-4">
          {recentActions.length > 0 && (
            <div className="flex flex-shrink-0 items-center gap-2 overflow-x-auto scrollbar-hide">
              <Clock className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-label="Recently used" />
              {recentActions.map(a => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => run(a.id)}
                  className="h-10 flex-shrink-0 whitespace-nowrap rounded-full border border-input px-4 text-sm text-foreground hover:bg-muted"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 space-y-6 overflow-y-auto pr-2">
            {cards.map(card => <BetaServiceGroup key={card.id} card={card} onAction={run} />)}
            {cards.length === 0 && <p className="text-base text-muted-foreground">No service cards are turned on for this store.</p>}
          </div>
        </div>
        <BetaSaleColumn lane={lane} />
      </div>
      <CSServiceDialogs
        active={active}
        close={close}
        operator={lane.operator}
        products={lane.products}
        cart={lane.cart}
        lastReceipt={lane.lastReceipt}
        toast={lane.toast}
        onAddGiftCard={(giftCard) => lane.setCart(prev => [...prev, giftCard])}
        onApplyPriceMatch={lane.applyPriceMatch}
        pinpadContext={lane.pinpadContext}
        checkContext={lane.laneCheckContext}
      />
    </>
  );
}