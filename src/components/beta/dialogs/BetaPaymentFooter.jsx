import React from "react";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";

// The foot of the payment pop-up: the way back, and the button that takes the payment.
export default function BetaPaymentFooter({ lane, pay, saving, onComplete }) {
  if (lane.giftCardMode) return (
    <>
      <BetaDialogButton disabled={lane.giftCardValidating} onClick={() => lane.setGiftCardMode(false)}>Back to tenders</BetaDialogButton>
      <BetaDialogButton tone="primary" busy={lane.giftCardValidating} onClick={lane.validateGiftCardTender}>Charge gift card</BetaDialogButton>
    </>
  );
  return (
    <>
      <BetaDialogButton disabled={saving} onClick={() => lane.setPaymentOpen(false)}>Back to sale</BetaDialogButton>
      <BetaDialogButton tone="primary" busy={saving} disabled={!pay.settled || !!pay.padBusy} onClick={onComplete}>
        {pay.padBusy === "confirm"
          ? `Customer approving on the ${pay.surface}...`
          : pay.settled ? "Complete sale" : `$${pay.balance.toFixed(2)} still due`}
      </BetaDialogButton>
    </>
  );
}