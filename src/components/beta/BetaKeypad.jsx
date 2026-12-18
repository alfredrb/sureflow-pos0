import React from "react";
import { Delete } from "lucide-react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const key = "flex aspect-square items-center justify-center border border-border text-2xl text-foreground transition-colors hover:bg-muted active:bg-accent disabled:opacity-50";

// Large touch keypad used by the beta sign-in and every beta prompt. The keys stay
// square, and the whole pad shrinks on a short screen so the pop-up still fits.
export default function BetaKeypad({ onDigit, onBackspace, disabled = false, decimal = false }) {
  return (
    <div className="mx-auto grid w-full max-w-[min(18rem,37.5vh)] grid-cols-3 self-start overflow-hidden rounded-xl border-2 border-foreground/70 bg-background">
      {DIGITS.map(d => (
        <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={key}>{d}</button>
      ))}
      {decimal ? (
        <button type="button" disabled={disabled} onClick={() => onDigit(".")} className={key}>.</button>
      ) : (
        <div className="aspect-square border border-border" />
      )}
      <button type="button" disabled={disabled} onClick={() => onDigit("0")} className={key}>0</button>
      <button type="button" disabled={disabled} onClick={onBackspace} aria-label="Delete" className={key}>
        <Delete className="h-6 w-6" />
      </button>
    </div>
  );
}