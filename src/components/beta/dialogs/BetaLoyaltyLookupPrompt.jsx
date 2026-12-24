import React from "react";
import { X } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaPadButton from "@/components/beta/dialogs/BetaPadButton";
import BetaLoyaltyMember from "@/components/beta/dialogs/BetaLoyaltyMember";

// Loyalty lookup in the beta look: the entry, then the member it found or word that
// nothing matched. The search, the pinpad entry and what goes on the sale are the
// standard register's own.
export default function BetaLoyaltyLookupPrompt({
  open, onClose, query, setQuery, result, loading, padBusy, padAvailable, canApply, onLookup, onAskPad, onApply, onLink, onAgain,
}) {
  const member = result?.found ? result.member : null;
  const missing = !!result && !result.found;
  const usable = canApply && member?.status === "active";
  const hasRewards = (member?.rewards_balance || 0) > 0;
  const asking = padBusy
    ? "The customer is keying their phone number. Ask them to look at the pinpad."
    : "Scan or enter a Loyalty ID or phone number.";

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      wide
      mark={missing ? <BetaDialogMark icon={X} tone="critical" /> : undefined}
      title={missing ? "No loyalty member found" : member ? "Loyalty member" : "Loyalty lookup"}
      description={missing ? "Nothing matches that Loyalty ID or phone number." : member ? undefined : asking}
      footer={
        <>
          {(!member || usable) && <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>}
          {missing && <BetaDialogButton tone="primary" onClick={onAgain}>Search again</BetaDialogButton>}
          {!result && (
            <BetaDialogButton tone="primary" busy={loading} disabled={padBusy || !query.trim()} onClick={onLookup}>Look up</BetaDialogButton>
          )}
          {usable && <BetaDialogButton tone={hasRewards ? undefined : "primary"} onClick={onLink}>Link only</BetaDialogButton>}
          {usable && hasRewards && <BetaDialogButton tone="primary" onClick={onApply}>Apply rewards</BetaDialogButton>}
          {member && !usable && <BetaDialogButton tone="primary" onClick={onClose}>Done</BetaDialogButton>}
        </>
      }
    >
      {!result && (
        <>
          <BetaEntryField autoFocus letters className="mt-6" label="Loyalty ID or phone" value={query} setValue={setQuery} onEnter={onLookup} />
          {padAvailable && (
            <BetaPadButton waiting={padBusy} disabled={loading} onClick={onAskPad}>Have the customer key their phone on the pinpad</BetaPadButton>
          )}
        </>
      )}
      {member && <BetaLoyaltyMember member={member} />}
    </BetaDialog>
  );
}