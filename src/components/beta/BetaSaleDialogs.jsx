import React from "react";
import POSCustomerDialogs from "@/components/pos/POSCustomerDialogs";
import POSActionCodeDialogs from "@/components/pos/POSActionCodeDialogs";
import BetaPaymentPrompt from "@/components/beta/dialogs/BetaPaymentPrompt";
import BetaGiftCardResult from "@/components/beta/dialogs/BetaGiftCardResult";
import BetaReceiptPrompt from "@/components/beta/dialogs/BetaReceiptPrompt";
import BetaQtyPricePrompts from "@/components/beta/dialogs/BetaQtyPricePrompts";
import BetaActionCodePrompt from "@/components/beta/dialogs/BetaActionCodePrompt";
import BetaPercentPrompt from "@/components/beta/dialogs/BetaPercentPrompt";
import BetaReadingPrompt from "@/components/beta/dialogs/BetaReadingPrompt";

// The sale's prompts. Payment, the gift card answer, the receipt and the keyed entries
// (quantity, price, action code, percent off, register reading) are the beta's own.
// The customer and lookup pop-ups are the standard register's components, which draw
// themselves in the beta look on a beta screen. The check station is still the standard
// register's own. All of them are driven by the beta lane.
export default function BetaSaleDialogs({ lane }) {
  return (
    <>
      <BetaPaymentPrompt lane={lane} />
      <BetaGiftCardResult lane={lane} />
      <BetaReceiptPrompt lane={lane} />
      <BetaQtyPricePrompts lane={lane} />
      <BetaActionCodePrompt lane={lane} />
      <BetaPercentPrompt lane={lane} />
      <BetaReadingPrompt lane={lane} />
      {/* The beta prompts above replace the standard register's own copies, which stay shut. */}
      <POSCustomerDialogs {...lane} giftCardResult={null} />
      <POSActionCodeDialogs {...lane} actionCodeOpen={false} percentOpen={false} readingOpen={false} />
    </>
  );
}