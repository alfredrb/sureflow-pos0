import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaKeypad from "@/components/beta/BetaKeypad";

// One number, keyed on the pad or the lane keyboard: a quantity, a price, a code.
export default function BetaNumberPrompt({
  open, onClose, title, description, label, value, setValue, decimal = false, maxLength = 9,
  hint, hintTone = "text-muted-foreground", submitLabel = "Apply", canSubmit = true, onSubmit,
}) {
  const ref = useRef(null);
  // A number already in the field when the prompt opens is replaced by the first key.
  const [fresh, setFresh] = useState(true);
  useEffect(() => { if (open) setFresh(true); }, [open]);

  const clean = (v) => {
    const kept = decimal ? v.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1") : v.replace(/\D/g, "");
    return kept.slice(0, maxLength);
  };
  const type = (v) => { setFresh(false); setValue(clean(v)); };
  const ready = !!value && canSubmit;
  const submit = () => ready && onSubmit();

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      keypad={
        <div onMouseDown={e => { e.preventDefault(); ref.current?.focus(); }}>
          <BetaKeypad decimal={decimal} onDigit={d => type((fresh ? "" : value) + d)} onBackspace={() => type(fresh ? "" : value.slice(0, -1))} />
        </div>
      }
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" disabled={!ready} onClick={submit}>{submitLabel}</BetaDialogButton>
        </>
      }
    >
      <Input
        ref={ref}
        autoFocus
        inputMode="none"
        autoComplete="off"
        value={value}
        onChange={e => type(e.target.value)}
        onFocus={e => e.target.select()}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        placeholder={label}
        aria-label={label}
        className="mt-6 h-14 font-mono text-2xl md:text-2xl"
      />
      {hint && <p className={`mt-3 text-sm ${hintTone}`}>{hint}</p>}
    </BetaDialog>
  );
}