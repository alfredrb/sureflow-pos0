import React, { useRef } from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaKeypad from "@/components/beta/BetaKeypad";

// Price check in the beta look. Finding the item is the standard register's own.
export default function BetaPriceCheckPrompt({ open, onClose, query, setQuery, found, notFound, onLookup }) {
  const ref = useRef(null);
  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Price check"
      description="Scan or key an item to see its price. Nothing is added to the sale."
      keypad={
        // Focus stays in the field, so a scan or the lane keyboard lands in it.
        <div onMouseDown={e => { e.preventDefault(); ref.current?.focus(); }}>
          <BetaKeypad onDigit={d => setQuery(query + d)} onBackspace={() => setQuery(query.slice(0, -1))} />
        </div>
      }
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Close</BetaDialogButton>
          <BetaDialogButton tone="primary" disabled={!query.trim()} onClick={onLookup}>Look up</BetaDialogButton>
        </>
      }
    >
      <BetaEntryField ref={ref} autoFocus className="mt-6" label="Item number or name" value={query} setValue={setQuery} onEnter={onLookup} />
      {notFound && <p className="mt-3 text-sm text-destructive">No item found for that entry.</p>}
      {found && (
        <div className="mt-5 rounded-lg border border-border p-5">
          <p className="text-base font-medium text-foreground">{found.name}</p>
          <p className="mt-1 font-mono text-sm text-muted-foreground">{found.sku}</p>
          <p className="mt-3 text-4xl font-bold tabular-nums">${(found.price || 0).toFixed(2)}</p>
          <p className="mt-2 text-sm text-muted-foreground">On hand: {found.stock_qty ?? 0}</p>
        </div>
      )}
    </BetaDialog>
  );
}