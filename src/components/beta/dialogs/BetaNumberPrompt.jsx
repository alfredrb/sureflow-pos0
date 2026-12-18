import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaKeypad from "@/components/beta/BetaKeypad";
import { cleanAmount } from "@/lib/betaEntry";

// One short entry keyed on the pad or the lane keyboard: a quantity, a price, a code.
// A number already in the field is replaced by the first key. `anyText` keeps it and
// edits it in place, for an entry that is not only digits (a register number).
export default function BetaNumberPrompt({
  open, onClose, title, description, label, value, setValue, decimal = false, anyText = false, maxLength = 9,
  hint, hintTone = "text-muted-foreground", submitLabel = "Apply", canSubmit = true, onSubmit,
}) {
  const ref = useRef(null);
  const [fresh, setFresh] = useState(!anyText);
  useEffect(() => { if (open) setFresh(!anyText); }, [open]);

  const clean = (v) => {
    const kept = anyText ? v : decimal ? cleanAmount(v) : v.replace(/\D/g, "");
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
        // Focus stays in the field, so keys on the lane keyboard land here and not on
        // the sale behind the pop-up.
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
        onFocus={e => fresh && e.target.select()}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        placeholder={label}
        aria-label={label}
        className="mt-6 h-14 font-mono text-2xl placeholder:font-body placeholder:text-base md:text-2xl"
      />
      {hint && <p className={`mt-3 text-sm ${hintTone}`}>{hint}</p>}
    </BetaDialog>
  );
}