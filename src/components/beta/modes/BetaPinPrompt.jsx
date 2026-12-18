import React, { useRef } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BetaKeypad from "@/components/beta/BetaKeypad";

// PIN prompt in the beta style, for a supervisor approving something at the lane.
export default function BetaPinPrompt({ open, title, description, pin, setPin, error, busy = false, submitLabel = "Authorize", onSubmit, onClose }) {
  const fieldRef = useRef(null);
  return (
    <Dialog open={open} onOpenChange={v => !v && !busy && onClose()}>
      <DialogContent className="max-w-2xl gap-0 p-0">
        <div className="grid grid-cols-1 gap-8 p-8 sm:grid-cols-2">
          <div>
            <DialogTitle className="font-heading text-2xl font-medium">{title}</DialogTitle>
            <DialogDescription className="mt-4 text-base">{description}</DialogDescription>
            <Input
              ref={fieldRef}
              type="password"
              autoFocus
              value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => e.key === "Enter" && pin && !busy && onSubmit()}
              placeholder="PIN"
              aria-label="PIN"
              className="mt-6 h-14 text-center font-mono text-2xl tracking-widest md:text-2xl"
            />
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          </div>
          {/* The keypad hands focus back to the PIN field. Keys typed on the lane keyboard
              with focus anywhere else are read as an item or transaction number and shown
              on the prompt line, which must never happen to a PIN. */}
          <div onMouseDown={e => { e.preventDefault(); fieldRef.current?.focus(); }}>
            <BetaKeypad disabled={busy} onDigit={d => setPin(pin + d)} onBackspace={() => setPin(pin.slice(0, -1))} />
          </div>
        </div>
        <div className="flex justify-center gap-4 border-t border-border p-5">
          <Button variant="outline" className="h-12 rounded-full px-8 text-base" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button
            className="h-12 rounded-full bg-brand px-8 text-base text-brand-foreground hover:bg-brand/90"
            disabled={!pin || busy}
            onClick={onSubmit}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}