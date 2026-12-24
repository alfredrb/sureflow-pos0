import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaKeypad from "@/components/beta/BetaKeypad";

const field = "h-14 font-mono text-2xl tracking-widest placeholder:font-body placeholder:text-base placeholder:tracking-normal md:text-2xl";

// Supervisor ID and PIN in the beta style. The keypad types into whichever field is
// in use, and a lane keyboard types straight into it. The check itself is the caller's.
export default function BetaCredentialPrompt({
  open, onClose, locked = false, title, description, note, idLabel = "Operator ID",
  operatorId, setOperatorId, pin, setPin, error, submitLabel = "Authorize", onSubmit, extra, children,
}) {
  const [active, setActive] = useState("id");
  const [busy, setBusy] = useState(false);
  const idRef = useRef(null);
  const pinRef = useRef(null);
  useEffect(() => { if (open) setActive("id"); }, [open]);

  const onPin = active === "pin";
  const value = onPin ? pin : operatorId;
  const setValue = onPin ? setPin : setOperatorId;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    // After a refused check the typing position goes back to the PIN, not the button.
    try { await onSubmit(); } finally { setBusy(false); pinRef.current?.focus(); }
  };
  // With no PIN yet the main button moves on to the PIN, so touch needs no extra tap.
  const next = () => (pin ? submit() : pinRef.current?.focus());

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      locked={locked || busy}
      title={title}
      description={description}
      keypad={
        // Focus stays in the field. Keys pressed with focus anywhere else are read as
        // an item number and shown on the prompt line, which must never happen to a PIN.
        <div onMouseDown={e => { e.preventDefault(); (onPin ? pinRef : idRef).current?.focus(); }}>
          <BetaKeypad disabled={busy} onDigit={d => setValue(value + d)} onBackspace={() => setValue(value.slice(0, -1))} />
        </div>
      }
      footer={
        <>
          {!locked && <BetaDialogButton disabled={busy} onClick={onClose}>Cancel</BetaDialogButton>}
          {extra}
          <BetaDialogButton tone="primary" busy={busy} disabled={!operatorId} onClick={next}>
            {pin ? submitLabel : "Continue"}
          </BetaDialogButton>
        </>
      }
    >
      {note && <p className="mt-3 rounded-md bg-warning px-3 py-2 text-sm text-warning-foreground">{note}</p>}
      {children}
      <Input
        ref={idRef}
        autoFocus
        inputMode="none"
        autoComplete="off"
        value={operatorId}
        onChange={e => setOperatorId(e.target.value)}
        onFocus={() => setActive("id")}
        onKeyDown={e => e.key === "Enter" && operatorId && pinRef.current?.focus()}
        placeholder={idLabel}
        aria-label={idLabel}
        className={`mt-6 ${field}`}
      />
      <Input
        ref={pinRef}
        type="password"
        inputMode="none"
        autoComplete="off"
        value={pin}
        onChange={e => setPin(e.target.value)}
        onFocus={() => setActive("pin")}
        onKeyDown={e => e.key === "Enter" && pin && submit()}
        placeholder="PIN"
        aria-label="PIN"
        className={`mt-4 ${field}`}
      />
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </BetaDialog>
  );
}