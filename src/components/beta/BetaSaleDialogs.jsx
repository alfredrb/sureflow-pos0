import React from "react";
import POSPaymentDialog from "@/components/pos/POSPaymentDialog";
import POSReceiptDialog from "@/components/pos/POSReceiptDialog";
import POSCustomerDialogs from "@/components/pos/POSCustomerDialogs";
import POSActionCodeDialogs from "@/components/pos/POSActionCodeDialogs";
import BetaQtyPricePrompts from "@/components/beta/dialogs/BetaQtyPricePrompts";
import BetaActionCodePrompt from "@/components/beta/dialogs/BetaActionCodePrompt";
import BetaPercentPrompt from "@/components/beta/dialogs/BetaPercentPrompt";
import BetaReadingPrompt from "@/components/beta/dialogs/BetaReadingPrompt";
import { OFFLINE_TENDERS } from "@/hooks/useBetaRegister";

// The sale's prompts. The keyed entries (quantity, price, action code, percent off,
// register reading) have the beta look; tender, receipt and the customer and lookup
// pop-ups are the standard register's own. All of them are driven by the beta lane.
export default function BetaSaleDialogs({ lane }) {
  return (
    <>
      <POSPaymentDialog
        open={lane.paymentOpen}
        onOpenChange={lane.setPaymentOpen}
        amountDue={lane.amountDue}
        loyaltyAppliedAmount={lane.loyaltyAppliedAmount}
        loyaltyMember={lane.loyaltyMember}
        allowedTenders={lane.isOffline ? OFFLINE_TENDERS : null}
        tenders={lane.tenders}
        onAddTender={(t) => lane.setTenders(prev => [...prev, t])}
        onRemoveTender={(i) => lane.setTenders(prev => prev.filter((_, idx) => idx !== i))}
        amountTendered={lane.amountTendered}
        setAmountTendered={lane.setAmountTendered}
        giftCardMode={lane.giftCardMode}
        setGiftCardMode={lane.setGiftCardMode}
        giftCardNumber={lane.giftCardNumber}
        setGiftCardNumber={lane.setGiftCardNumber}
        giftCardAmount={lane.giftCardAmount}
        setGiftCardAmount={lane.setGiftCardAmount}
        giftCardError={lane.giftCardError}
        giftCardValidating={lane.giftCardValidating}
        onOpenLoyaltySignup={() => lane.setLoyaltySignupOpen(true)}
        onSubmit={lane.completeSale}
        onSubmitGiftCard={lane.validateGiftCardTender}
        tenderRequest={lane.tenderKeyRequest}
        onTenderRequestHandled={() => lane.setTenderKeyRequest(null)}
        pinpadContext={lane.pinpadContext}
        poleContext={lane.poleContext}
        checkContext={lane.laneCheckContext}
      />
      <POSReceiptDialog
        receiptData={lane.receiptData}
        taxExempt={lane.receiptData?.taxExempt || lane.taxExemptProfile}
        storeConfig={lane.storeConfig}
        storeInfo={lane.storeInfo}
        operator={lane.operator}
        registerId={lane.registerId}
        toast={lane.toast}
        onClose={() => { lane.setReceiptData(null); lane.setTaxExemptProfile(null); }}
        onDone={() => lane.setReceiptData(null)}
      />
      <BetaQtyPricePrompts lane={lane} />
      <BetaActionCodePrompt lane={lane} />
      <BetaPercentPrompt lane={lane} />
      <BetaReadingPrompt lane={lane} />
      <POSCustomerDialogs {...lane} />
      {/* The three prompts above replace the standard register's own copies, which stay shut. */}
      <POSActionCodeDialogs {...lane} actionCodeOpen={false} percentOpen={false} readingOpen={false} />
    </>
  );
}