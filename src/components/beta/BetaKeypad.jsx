import React from "react";
import { Delete } from "lucide-react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

// Large touch keypad used by the beta sign-in and key-in prompts.
export default function BetaKeypad({ onDigit, onBackspace, disabled = false }) {
  return (
    <div className="grid grid-cols-3 overflow-hidden rounded-xl border-2 border-foreground/70 bg-background">
      {KEYS.map((k, i) =>
        k === "" ? (
          <div key={i} className="border border-border" />
        ) : (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => (k === "back" ? onBackspace() : onDigit(k))}
            className="flex h-16 items-center justify-center border border-border text-2xl text-foreground transition-colors hover:bg-muted active:bg-accent disabled:opacity-50"
          >
            {k === "back" ? <Delete className="h-6 w-6" /> : k}
          </button>
        )
      )}
    </div>
  );
}