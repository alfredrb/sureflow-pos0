import React, { useEffect, useState } from "react";
import BetaNumberPrompt from "@/components/beta/dialogs/BetaNumberPrompt";

// Register reading: the operator keys the register to read, and the slip prints.
// It opens on this lane's own register.
export default function BetaReadingPrompt({ lane }) {
  const [value, setValue] = useState("");
  useEffect(() => { if (lane.readingOpen) setValue(lane.registerId || ""); }, [lane.readingOpen]);

  return (
    <BetaNumberPrompt
      open={lane.readingOpen}
      onClose={() => lane.setReadingOpen(false)}
      title="Register reading"
      description="Key in the register to read. The slip prints the start of day, current and end of day totals by tender."
      label="Register"
      anyText
      maxLength={12}
      value={value}
      setValue={setValue}
      canSubmit={!!value.trim()}
      submitLabel="Print"
      onSubmit={() => lane.printReading(value.trim())}
    />
  );
}