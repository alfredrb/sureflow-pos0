import React, { useRef } from "react";
import { Input } from "@/components/ui/input";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaKeypad from "@/components/beta/BetaKeypad";

// PIN prompt in the beta style, for a supervisor approving something at the lane.
export default function BetaPinPrompt({ open, title, description, pin, setPin, error, busy = false, submitLabel = "Authorize", onSubmit, onClose }) {
  const fieldRef = useRef(null);
  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      locked={busy}
      title={title}
      description={description}
      keypad={
        // The keypad hands focus back to the PIN field. Keys typed on the lane keyboard
        // with focus anywhere else are read as an item or transaction number and shown
        // on the prompt line, which must never happen to a PIN.
        <div onMouseDown={e => { e.preventDefault(); fieldRef.current?.focus(); }}>
          <BetaKeypad disabled={busy} onDigit={d => setPin(pin + d)} onBackspace={() => setPin(pin.slice(0, -1))} />
        </div>
      }
      footer={
        <>
          <BetaDialogButton disabled={busy} onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" busy={busy} disabled={!pin} onClick={onSubmit}>{submitLabel}</BetaDialogButton>
        </>
      }
    >
      <Input
        ref={fieldRef}
        type="password"
        autoFocus
        value={pin}
        onChange={e => setPin(e.target.value)}
        onKeyDown={e => e.key === "Enter" && pin && !busy && onSubmit()}
        placeholder="PIN"
        aria-label="PIN"
        className="mt-6 h-14 font-mono text-2xl tracking-widest placeholder:font-body placeholder:text-base placeholder:tracking-normal md:text-2xl"
      />
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </BetaDialog>
  );
}