import React, { useEffect, useState } from "react";
import BetaNumberPrompt from "@/components/beta/dialogs/BetaNumberPrompt";

// Any percent off the whole sale. The fixed percentages apply straight away and never
// open this prompt.
export default function BetaPercentPrompt({ lane }) {
  const [value, setValue] = useState("");
  useEffect(() => { if (lane.percentOpen) setValue(""); }, [lane.percentOpen]);

  const pct = parseFloat(value);
  const valid = pct > 0 && pct <= 100;
  const wrong = !!value && !valid;

  return (
    <BetaNumberPrompt
      open={lane.percentOpen}
      onClose={() => lane.setPercentOpen(false)}
      title="Percent off sale"
      description="Key in the percent to take off every line of this sale."
      label="Percent"
      maxLength={3}
      value={value}
      setValue={setValue}
      hint={wrong ? "Enter 1 to 100" : "From 1 to 100"}
      hintTone={wrong ? "text-critical" : undefined}
      canSubmit={valid}
      onSubmit={() => lane.applyPercentOff(pct)}
    />
  );
}