import React from "react";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import useLastValue from "@/hooks/useLastValue";

// Step 2 of a cash void: the manager's ID and PIN on the keypad, and an optional
// reason for the void slip.
export default function BetaVoidApproval({
  open, onClose, picked, onBack, warning, reason, setReason, mgrId, setMgrId, mgrPin, setMgrPin, error, onApprove,
}) {
  const sale = useLastValue(picked) || {};
  return (
    <BetaCredentialPrompt
      open={open}
      onClose={onClose}
      title="Manager approval to void"
      description={`Transaction ${sale.transaction_id}, rung on ${sale.register_id} for $${Number(sale.total || 0).toFixed(2)}.`}
      note={warning}
      idLabel="Manager ID"
      operatorId={mgrId}
      setOperatorId={setMgrId}
      pin={mgrPin}
      setPin={setMgrPin}
      error={error}
      submitLabel="Approve and void"
      onSubmit={onApprove}
      extra={<BetaDialogButton onClick={onBack}>Back</BetaDialogButton>}
    >
      <BetaEntryField plain className="mt-5" label="Reason (optional)" value={reason} setValue={setReason} />
    </BetaCredentialPrompt>
  );
}