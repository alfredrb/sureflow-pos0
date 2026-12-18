import React from "react";
import GiftCardSeller from "@/components/GiftCardSeller";
import LoyaltyLookupDialog from "@/components/pos/LoyaltyLookupDialog";
import LoyaltySignUpDialog from "@/components/pos/LoyaltySignUpDialog";
import CSGiftCardBalanceDialog from "@/components/cs/CSGiftCardBalanceDialog";
import CSGiftCardReloadDialog from "@/components/cs/CSGiftCardReloadDialog";
import CSGiftCardHistoryDialog from "@/components/cs/CSGiftCardHistoryDialog";
import CSGiftCardLostDialog from "@/components/cs/CSGiftCardLostDialog";
import CSGiftCardCashOutDialog from "@/components/cs/CSGiftCardCashOutDialog";
import CSCheckCashingDialog from "@/components/cs/CSCheckCashingDialog";
import CSPriceMatchDialog from "@/components/cs/CSPriceMatchDialog";
import CSGiftReceiptDialog from "@/components/cs/CSGiftReceiptDialog";
import CSPurchaseHistoryDialog from "@/components/cs/CSPurchaseHistoryDialog";
import CSRainCheckDialog from "@/components/cs/CSRainCheckDialog";

// One dialog per Customer Service action. `active` is the action id currently open.
export default function CSServiceDialogs({
  active, close, operator, products = [], cart = [], lastReceipt, toast,
  onAddGiftCard, onApplyPriceMatch, pinpadContext, checkContext,
}) {
  return (
    <>
      {active === "gc_sell" && (
        <GiftCardSeller operator={operator} onAddToCart={onAddGiftCard} onClose={close} />
      )}
      <CSGiftCardBalanceDialog open={active === "gc_balance"} onClose={close} pinpadContext={pinpadContext} />
      <CSGiftCardReloadDialog open={active === "gc_reload"} onClose={close} operator={operator} toast={toast} pinpadContext={pinpadContext} />
      <CSGiftCardHistoryDialog open={active === "gc_history"} onClose={close} operator={operator} toast={toast} />
      <CSGiftCardLostDialog open={active === "gc_lost"} onClose={close} operator={operator} toast={toast} />
      <CSGiftCardCashOutDialog open={active === "gc_cashout"} onClose={close} operator={operator} toast={toast} />

      <LoyaltyLookupDialog open={active === "loy_lookup"} onClose={close} canApply={false} toast={toast} />
      <LoyaltySignUpDialog open={active === "loy_signup"} onClose={close} operator={operator} toast={toast} />

      <CSPriceMatchDialog open={active === "ret_price_match"} onClose={close} operator={operator} cart={cart} onApplyPriceMatch={onApplyPriceMatch} toast={toast} />
      <CSCheckCashingDialog open={active === "chk_cash"} onClose={close} operator={operator} toast={toast} checkContext={checkContext} />
      <CSGiftReceiptDialog open={active === "rec_gift"} onClose={close} operator={operator} lastReceipt={lastReceipt} toast={toast} />
      <CSPurchaseHistoryDialog open={active === "cus_history"} onClose={close} operator={operator} toast={toast} />
      <CSRainCheckDialog open={active === "cus_raincheck"} onClose={close} operator={operator} products={products} toast={toast} />
    </>
  );
}