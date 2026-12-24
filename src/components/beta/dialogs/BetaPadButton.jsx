import React from "react";

// The button under a field that hands the entry to the customer's pinpad.
export default function BetaPadButton({ waiting = false, disabled = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || waiting}
      className="mt-3 h-11 w-full rounded-md border border-border text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-50"
    >
      {waiting ? "Waiting on the pinpad..." : children}
    </button>
  );
}