import React from "react";
import { Headphones } from "lucide-react";
import useCsDesk from "@/hooks/useCsDesk";
import CSServiceCard from "@/components/cs/CSServiceCard";
import CSRecentRow from "@/components/cs/CSRecentRow";
import CSServiceDialogs from "@/components/cs/CSServiceDialogs";
import POSNoReceiptReturn from "@/components/pos/POSNoReceiptReturn";

// The Customer Service desk: grouped service cards, a Recently Used row, and one
// dialog per service action. The no-receipt return takes over the panel because
// it is a full flow rather than a dialog.
export default function CSServicePanel({
  operator, products = [], cart = [], lastReceipt, toast, loadData,
  onAddGiftCard, onPreviewChange, onApplyPriceMatch, pinpadContext, checkContext,
}) {
  const { cards, recent, active, run, close } = useCsDesk();

  // No-receipt return replaces the card grid until the operator backs out.
  if (active === "ret_no_receipt") {
    return (
      <POSNoReceiptReturn
        mode="no_receipt"
        operator={operator}
        products={products}
        loadData={loadData}
        toast={toast}
        onPreviewChange={onPreviewChange}
        onBack={() => { onPreviewChange?.(null); close(); }}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden">
      <div className="flex items-center gap-2 flex-shrink-0">
        <Headphones className="w-4 h-4 text-amber-400" />
        <p className="text-amber-300 text-xs uppercase tracking-widest font-bold">Customer Service</p>
      </div>

      <CSRecentRow recent={recent} onAction={run} />

      <div className="flex-1 overflow-y-auto grid grid-cols-1 xl:grid-cols-2 gap-3 auto-rows-min pr-1">
        {cards.map((card) => <CSServiceCard key={card.id} card={card} onAction={run} />)}
        {cards.length === 0 && (
          <p className="text-amber-300/30 text-xs">No service cards are enabled for this store.</p>
        )}
      </div>

      <CSServiceDialogs
        active={active}
        close={close}
        operator={operator}
        products={products}
        cart={cart}
        lastReceipt={lastReceipt}
        toast={toast}
        onAddGiftCard={onAddGiftCard}
        onApplyPriceMatch={onApplyPriceMatch}
        pinpadContext={pinpadContext}
        checkContext={checkContext}
      />
    </div>
  );
}