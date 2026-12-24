import React from "react";
import { BadgePercent } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";
import useLastValue from "@/hooks/useLastValue";
import { associateSummary } from "@/lib/associateDiscount";

// Associate discount in the beta look: the associate's ID and PIN on the keypad, or,
// once the discount is on the sale, who it is for and the way to take it off. The check
// and the markdown are the standard register's own.
export default function BetaAssociateDiscountPrompt({ discount: d }) {
  const on = !!d.applied;
  // What the pop-up is about stays on screen while it closes.
  const shown = useLastValue(d.applied);
  return (
    <>
      <BetaCredentialPrompt
        open={d.open && !on}
        onClose={d.close}
        title="Associate discount"
        description="The associate keys their own Operator ID and PIN. You cannot ring your own discount."
        idLabel="Associate's Operator ID"
        operatorId={d.associateId}
        setOperatorId={d.setAssociateId}
        pin={d.pin}
        setPin={d.setPin}
        error={d.error}
        submitLabel="Apply discount"
        onSubmit={d.verify}
      />
      <BetaDialog
        open={d.open && on}
        onClose={d.close}
        mark={<BetaDialogMark icon={BadgePercent} tone="success" />}
        title="Associate discount is on"
        description="Qualifying items are marked down as they are rung."
        footer={
          <>
            <BetaDialogButton onClick={d.remove}>Remove discount</BetaDialogButton>
            <BetaDialogButton tone="primary" onClick={d.close}>Done</BetaDialogButton>
          </>
        }
      >
        <BetaDetailRows rows={associateSummary(shown, d.saved)} />
      </BetaDialog>
    </>
  );
}