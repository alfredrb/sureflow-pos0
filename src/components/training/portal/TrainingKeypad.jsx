import React from "react";
import { Delete } from "lucide-react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];

// On-screen number pad, for a touch terminal with no keyboard attached.
export default function TrainingKeypad({ onDigit, onBackspace, onClear }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => (k === "clear" ? onClear() : k === "back" ? onBackspace() : onDigit(k))}
          className="h-12 rounded-lg border border-border bg-muted font-heading text-lg font-semibold text-foreground transition-colors hover:bg-accent active:scale-95"
        >
          {k === "clear" ? <span className="text-sm">Clear</span> : k === "back" ? <Delete className="mx-auto h-5 w-5" /> : k}
        </button>
      ))}
    </div>
  );
}