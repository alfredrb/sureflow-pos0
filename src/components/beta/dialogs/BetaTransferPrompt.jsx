import React from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaPickList from "@/components/beta/dialogs/BetaPickList";

// Retrieve a transferred sale, in the beta look: scan or key the slip, or pick the
// sale. Matching the number and bringing the sale in are the standard register's own.
export default function BetaTransferPrompt({ open, onClose, code, setCode, pending, loading, onSubmit, onRetrieve }) {
  const submit = () => code.trim() && onSubmit();
  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Retrieve transferred sale"
      description="Scan the transfer slip, key its number, or pick the sale from the list."
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" disabled={!code.trim()} onClick={submit}>Retrieve</BetaDialogButton>
        </>
      }
    >
      <BetaEntryField autoFocus className="mt-6" label="Transfer number" value={code} setValue={setCode} onEnter={submit} />
      <BetaPickList
        heading="Waiting to be transferred in"
        empty={loading ? "Loading transfers..." : "No sales are waiting to be transferred in."}
        rows={pending.map(r => ({
          id: r.id, title: r.suspend_id, amount: r.total, item: r,
          detail: `${r.item_count} item(s), from ${r.register_id}, ${r.operator_name}${r.training_mode ? ", TRAINING" : ""}`,
        }))}
        onPick={onRetrieve}
      />
    </BetaDialog>
  );
}