import React, { useRef, useState } from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaPickList from "@/components/beta/dialogs/BetaPickList";

// Resume a suspended sale, in the beta look: scan or key the slip, or pick the sale.
// Checking the suspend number and bringing the sale back are the standard register's
// own. One lookup runs at a time.
export default function BetaResumePrompt({ open, onClose, code, setCode, error, list, onLookup }) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async (value) => {
    if (running.current || !value) return;
    running.current = true;
    setBusy(true);
    try { await onLookup(value); } finally { running.current = false; setBusy(false); }
  };

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Resume a suspended sale"
      description="Scan the suspend slip, key its number, or pick the sale from the list."
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" busy={busy} disabled={!code} onClick={() => run(code)}>Resume</BetaDialogButton>
        </>
      }
    >
      <BetaEntryField autoFocus className="mt-6" label="Suspend number" value={code} setValue={setCode} onEnter={() => run(code)} />
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      <BetaPickList
        heading="Suspended at this store"
        empty="No suspended sales."
        rows={list.map(s => ({
          id: s.id, title: s.suspend_id, amount: s.total, item: s,
          detail: `${s.item_count} item(s), ${s.register_id}, ${s.operator_name}`,
        }))}
        onPick={s => run(s.suspend_id)}
      />
    </BetaDialog>
  );
}