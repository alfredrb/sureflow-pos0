import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
    <Dialog open={open} onOpenChange={v => !v && !loading && onClose()}>
      <DialogContent className="max-w-2xl gap-0 p-0">
        <div className="grid grid-cols-1 gap-8 p-8 sm:grid-cols-2">
          <div>
            <DialogTitle className="font-heading text-2xl font-medium">
              {isId ? "Enter Operator ID" : "Enter PIN"}
            </DialogTitle>
            <DialogDescription className="mt-4 text-base">
              {isId ? "Key in your Operator ID to start." : `Enter the PIN for operator ${operatorId}.`}
            </DialogDescription>
            <div className="mt-6 flex h-14 items-center rounded-md border border-input px-4 font-mono text-2xl tracking-widest text-foreground">
              {value
                ? (isId ? value : "•".repeat(value.length))
                : <span className="font-body text-base tracking-normal text-muted-foreground">{isId ? "Operator ID" : "PIN"}</span>}
            </div>
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          </div>
          <BetaKeypad
            disabled={loading}
            onDigit={d => setValue(prev => (prev.length >= 6 ? prev : prev + d))}
            onBackspace={() => setValue(prev => prev.slice(0, -1))}
          />
        </div>
        <div className="flex justify-center gap-4 border-t border-border p-5">
          <Button
            variant="outline"
            className="h-12 rounded-full px-8 text-base"
            disabled={loading}
            onClick={isId ? onClose : () => { setStep("id"); setPin(""); }}
          >
            {isId ? "Cancel" : "Back"}
          </Button>
          <Button
            className="h-12 rounded-full bg-brand px-8 text-base text-brand-foreground hover:bg-brand/90"
            disabled={!value || loading}
            onClick={next}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isId ? "Continue" : "Sign in"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}