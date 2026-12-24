import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaNumberPrompt from "@/components/beta/dialogs/BetaNumberPrompt";
import useLastValue from "@/hooks/useLastValue";

const shown = (d) => [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");

// The date eight keyed digits (MMDDYYYY) spell, in the form the age check reads. A date
// that does not exist, or a year before 1900, goes through as text the check refuses.
const toDate = (d) => {
  if (d.length < 8) return "";
  const [mm, dd, yyyy] = [d.slice(0, 2), d.slice(2, 4), d.slice(4)];
  const date = new Date(Date.UTC(+yyyy, +mm - 1, +dd));
  const real = +yyyy >= 1900 && date.getUTCFullYear() === +yyyy && date.getUTCMonth() === +mm - 1 && date.getUTCDate() === +dd;
  return real ? `${yyyy}-${mm}-${dd}` : "not a date";
};

// Age check in the beta look. 18 is a yes or no; 21 takes the date of birth on the
// keypad. Whether the customer is old enough is the standard register's own check.
export default function BetaIdCheckPrompt({ open, onClose, product, age, limit, error, setBirthday, onVerify }) {
  const [digits, setDigits] = useState("");
  useEffect(() => { if (open) setDigits(""); }, [open]);
  // What the pop-up is about stays on screen while it closes.
  const about = useLastValue(open ? { age, name: product?.name || "this item", limit } : null) || {};
  const type = (d) => { setDigits(d); setBirthday(toDate(d)); };

  if (about.age === 18) return (
    <BetaDialog
      open={open}
      onClose={onClose}
      mark={<BetaDialogMark icon={ShieldCheck} tone="warning" />}
      title="ID needed: 18 or older"
      description={`Check the customer's ID and confirm they are 18 or older before selling ${about.name}.`}
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" onClick={onVerify}>Confirm and add</BetaDialogButton>
        </>
      }
    />
  );

  return (
    <BetaNumberPrompt
      open={open}
      onClose={onClose}
      title={`ID needed: ${about.age} or older`}
      description={`Key the customer's date of birth before selling ${about.name}.`}
      label="Date of birth (MMDDYYYY)"
      value={shown(digits)}
      setValue={type}
      maxLength={8}
      hint={error || `Born on or before ${about.limit}.`}
      hintTone={error ? "text-destructive" : undefined}
      submitLabel="Verify and add"
      canSubmit={digits.length === 8}
      onSubmit={onVerify}
    />
  );
}