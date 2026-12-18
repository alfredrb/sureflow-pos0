import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import BetaKeypad from "@/components/beta/BetaKeypad";
import { usePinpadKeys } from "@/hooks/usePinpadKeys";

const MAX = 24;

// Key in an item number or barcode by hand. It rings up through the same path as a scan.
export default function BetaKeyInDialog({ open, onClose, onSubmit }) {
  const [code, setCode] = useState("");
  useEffect(() => { if (open) setCode(""); }, [open]);

  const submit = () => {
    if (!code) return;
    onSubmit(code);
    onClose();
  };

  usePinpadKeys({ active: open, value: code, setValue: setCode, maxLength: MAX, onEnter: submit });

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl gap-0 p-0">
        <div className="grid grid-cols-1 gap-8 p-8 sm:grid-cols-2">
          <div>
            <DialogTitle className="font-heading text-2xl font-medium">Key in item</DialogTitle>
            <DialogDescription className="mt-4 text-base">Enter the item number or the digits under the barcode.</DialogDescription>
            <div className="mt-6 flex h-14 items-center overflow-hidden rounded-md border border-input px-4 font-mono text-2xl text-foreground">
              {code || <span className="font-body text-base text-muted-foreground">Item number</span>}
            </div>
          </div>
          <BetaKeypad
            onDigit={d => setCode(prev => (prev.length >= MAX ? prev : prev + d))}
            onBackspace={() => setCode(prev => prev.slice(0, -1))}
          />
        </div>
        <div className="flex justify-center gap-4 border-t border-border p-5">
          <Button variant="outline" className="h-12 rounded-full px-8 text-base" onClick={onClose}>Cancel</Button>
          <Button className="h-12 rounded-full bg-brand px-8 text-base text-brand-foreground hover:bg-brand/90" disabled={!code} onClick={submit}>
            Add item
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}