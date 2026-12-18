import React from "react";
import POSPaymentDialog from "@/components/pos/POSPaymentDialog";
import POSReceiptDialog from "@/components/pos/POSReceiptDialog";
import POSQtyPriceDialogs from "@/components/pos/POSQtyPriceDialogs";
import POSCustomerDialogs from "@/components/pos/POSCustomerDialogs";
import POSActionCodeDialogs from "@/components/pos/POSActionCodeDialogs";
import { OFFLINE_TENDERS } from "@/hooks/useBetaRegister";

// The standard register's own tender, receipt and sale prompts, driven by the beta lane.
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
      <POSQtyPriceDialogs
        qtyOpen={lane.qtyDialog}
        setQtyOpen={lane.setQtyDialog}
        qtyValue={lane.qtyValue}
        setQtyValue={lane.setQtyValue}
        onApplyQty={lane.applyQty}
        priceOpen={lane.priceEditSku !== null}
        onClosePrice={() => { lane.setPriceEditSku(null); lane.setPriceEditValue(""); }}
        priceValue={lane.priceEditValue}
        setPriceValue={lane.setPriceEditValue}
        onApplyPrice={lane.applyPriceEdit}
      />
      <POSCustomerDialogs {...lane} />
      <POSActionCodeDialogs {...lane} />
    </>
  );
}