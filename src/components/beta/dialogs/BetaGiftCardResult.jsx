import React, { useState } from "react";
import { Check, X } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import useLastValue from "@/hooks/useLastValue";

const money = (n) => `$${Number(n).toFixed(2)}`;

// The answer to a gift card charge: approved, with the card's new balance, or declined.
// Nothing is taken from the card until Complete payment, which runs once.
export default function BetaGiftCardResult({ lane }) {
  const result = useLastValue(lane.giftCardResult);
  const [busy, setBusy] = useState(false);
  const approved = !!result?.approved;
  const complete = async () => {
    if (busy) return;
    setBusy(true);
    try { await lane.completeGiftCardSale(); } finally { setBusy(false); }
  };

  return (
    <BetaDialog
      open={!!lane.giftCardResult}
      onClose={lane.closeGiftCardResult}
      locked={busy}
      mark={<BetaDialogMark icon={approved ? Check : X} tone={approved ? "success" : "critical"} />}
      title={approved ? "Payment approved" : "Payment declined"}
      description={result?.message}
      footer={
        <>
          <BetaDialogButton disabled={busy} onClick={lane.closeGiftCardResult}>{approved ? "Close" : "Back"}</BetaDialogButton>
          {approved && <BetaDialogButton tone="primary" busy={busy} onClick={complete}>Complete payment</BetaDialogButton>}
        </>
      }
    >
      {approved && (
        <BetaDetailRows
          rows={[
            { label: "Card", value: result.card.card_number },
            { label: "Charge amount", value: money(result.chargeAmount) },
            { label: "Old balance", value: money(result.card.balance) },
            { label: "New balance", value: money(result.card.balance - result.chargeAmount) },
          ]}
        />
      )}
    </BetaDialog>
  );
}