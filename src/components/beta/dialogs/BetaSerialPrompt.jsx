import React from "react";
import { ScanLine, X } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import useLastValue from "@/hooks/useLastValue";

// Serial number capture in the beta look. Which serials count and when the item goes
// on the sale are the standard register's own.
export default function BetaSerialPrompt({
  open, onClose, product, needed, serials, current, setCurrent, error, inputRef, onAdd, onRemove, onConfirm,
}) {
  const item = useLastValue(product);
  const remaining = Math.max(0, needed - serials.length);

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      mark={<BetaDialogMark icon={ScanLine} />}
      title="Serial number needed"
      description={`${item?.name || "This item"} is a serialized item. ${needed > 1 ? `Scan or enter ${needed} serial numbers.` : "Scan or enter the serial number."}`}
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          {remaining > 0 ? (
            <BetaDialogButton tone="primary" onClick={onAdd}>{serials.length > 0 ? `Add (${serials.length} of ${needed})` : "Add"}</BetaDialogButton>
          ) : (
            <BetaDialogButton tone="primary" onClick={onConfirm}>Confirm</BetaDialogButton>
          )}
        </>
      }
    >
      {serials.length > 0 && (
        <ul className="mt-5 divide-y divide-border rounded-lg border border-border">
          {serials.map((s, i) => (
            <li key={s} className="flex items-center justify-between gap-3 py-1 pl-4 pr-1">
              <span className="min-w-0 break-all font-mono text-base text-foreground">{s}</span>
              <button
                type="button"
                onClick={() => onRemove(i)}
                aria-label={`Remove ${s}`}
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 && (
        <BetaEntryField
          ref={inputRef}
          autoFocus
          className="mt-5"
          label={remaining > 1 ? `Serial number ${serials.length + 1} of ${needed}` : "Serial number"}
          value={current}
          setValue={setCurrent}
          onEnter={onAdd}
        />
      )}
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </BetaDialog>
  );
}