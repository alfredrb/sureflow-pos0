import React, { useEffect, useState } from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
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
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Key in item"
      description="Enter the item number or the digits under the barcode."
      keypad={
        <BetaKeypad
          onDigit={d => setCode(prev => (prev.length >= MAX ? prev : prev + d))}
          onBackspace={() => setCode(prev => prev.slice(0, -1))}
        />
      }
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" disabled={!code} onClick={submit}>Add item</BetaDialogButton>
        </>
      }
    >
      <div className="mt-6 flex h-14 items-center overflow-hidden rounded-md border border-input px-4 font-mono text-2xl text-foreground">
        {code || <span className="font-body text-base text-muted-foreground">Item number</span>}
      </div>
    </BetaDialog>
  );
}