import React from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaPickList from "@/components/beta/dialogs/BetaPickList";
import BetaVoidApproval from "@/components/beta/dialogs/BetaVoidApproval";

const WARNING = "The sale is removed from the books, stock goes back on hand and rewards are reversed. Hand the cash back to the customer: the drawer reads over until you do.";

// Void a cash sale from this shift, in the beta look. Step 1 picks the sale, step 2 is
// the manager's approval. Which sales can be voided, the approval check and the void
// itself are the standard register's own.
export default function BetaVoidCashPrompt({ open, onClose, sales, picked, setPicked, scan, setScan, error, onFind, ...approval }) {
  const find = () => scan.trim() && onFind();
  return (
    <>
      <BetaDialog
        open={open && !picked}
        onClose={onClose}
        title="Void a cash sale"
        description="Scan or key the transaction number, or pick the sale from this shift."
        footer={
          <>
            <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
            <BetaDialogButton tone="primary" disabled={!scan.trim()} onClick={find}>Find</BetaDialogButton>
          </>
        }
      >
        <p className="mt-4 rounded-md bg-warning px-3 py-2 text-sm text-warning-foreground">{WARNING}</p>
        <BetaEntryField autoFocus className="mt-5" label="Transaction number" value={scan} setValue={setScan} onEnter={find} />
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        <BetaPickList
          heading="Cash sales this shift"
          empty="No cash sales on this shift can be voided."
          rows={sales.map(s => ({
            id: s.id, title: s.transaction_id, amount: s.total, item: s,
            detail: `${new Date(s.sale_date || s.created_date).toLocaleTimeString()}, ${(s.items || []).length} line(s)`,
          }))}
          onPick={setPicked}
        />
      </BetaDialog>
      <BetaVoidApproval
        open={open && !!picked}
        onClose={onClose}
        picked={picked}
        onBack={() => setPicked(null)}
        warning={WARNING}
        error={error}
        {...approval}
      />
    </>
  );
}