import React, { useEffect, useState } from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaKeypad from "@/components/beta/BetaKeypad";
import { usePinpadKeys } from "@/hooks/usePinpadKeys";

// Two-step associate sign-in: Operator ID, then PIN. onSubmit resolves false when
// the sign-in is refused, which starts the prompt over at the Operator ID.
export default function BetaSignInDialog({ open, onClose, onSubmit, loading, error }) {
  const [step, setStep] = useState("id");
  const [operatorId, setOperatorId] = useState("");
  const [pin, setPin] = useState("");

  const reset = () => { setStep("id"); setOperatorId(""); setPin(""); };
  useEffect(() => { if (open) reset(); }, [open]);

  const isId = step === "id";
  const value = isId ? operatorId : pin;
  const setValue = isId ? setOperatorId : setPin;

  const next = async () => {
    if (!value || loading) return;
    if (isId) { setStep("pin"); return; }
    const ok = await onSubmit(operatorId, pin);
    if (!ok) reset();
  };

  usePinpadKeys({ active: open && !loading, value, setValue, onEnter: next });

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      locked={loading}
      title={isId ? "Enter Operator ID" : "Enter PIN"}
      description={isId ? "Key in your Operator ID to start." : `Enter the PIN for operator ${operatorId}.`}
      keypad={
        <BetaKeypad
          disabled={loading}
          onDigit={d => setValue(prev => (prev.length >= 6 ? prev : prev + d))}
          onBackspace={() => setValue(prev => prev.slice(0, -1))}
        />
      }
      footer={
        <>
          <BetaDialogButton disabled={loading} onClick={isId ? onClose : () => { setStep("id"); setPin(""); }}>
            {isId ? "Cancel" : "Back"}
          </BetaDialogButton>
          <BetaDialogButton tone="primary" busy={loading} disabled={!value} onClick={next}>
            {isId ? "Continue" : "Sign in"}
          </BetaDialogButton>
        </>
      }
    >
      <div className="mt-6 flex h-14 items-center rounded-md border border-input px-4 font-mono text-2xl tracking-widest text-foreground">
        {value
          ? (isId ? value : "•".repeat(value.length))
          : <span className="font-body text-base tracking-normal text-muted-foreground">{isId ? "Operator ID" : "PIN"}</span>}
      </div>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </BetaDialog>
  );
}