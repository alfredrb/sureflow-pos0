import React from "react";
import { Input } from "@/components/ui/input";

const LOOKS = {
  code: "h-14 font-mono text-2xl placeholder:font-body placeholder:text-base md:text-2xl",
  text: "h-12 text-base md:text-base",
};

// The field a beta pop-up takes a scanned or keyed entry in: large for a number or a
// code, `plain` for words. Enter runs the entry. `letters` lets the lane's on-screen
// keyboard type into the field.
const BetaEntryField = React.forwardRef(function BetaEntryField(
  { value, setValue, label, onEnter, plain = false, letters = false, className = "", ...props },
  ref,
) {
  return (
    <Input
      ref={ref}
      autoComplete="off"
      data-softkeyboard={letters || undefined}
      value={value}
      onChange={e => setValue(e.target.value)}
      onKeyDown={e => { if (e.key === "Enter" && onEnter) { e.preventDefault(); onEnter(); } }}
      placeholder={label}
      aria-label={label}
      className={`${LOOKS[plain ? "text" : "code"]} ${className}`}
      {...props}
    />
  );
});

export default BetaEntryField;