import React from "react";

// A label and an amount on one line of the on-screen receipt.
export default function BetaReceiptRow({ label, amount, bold = false, minus = false }) {
  return (
    <p className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span className="min-w-0 break-words">{label}</span>
      <span className="flex-shrink-0 tabular-nums">{minus ? "−" : ""}${Number(amount).toFixed(2)}</span>
    </p>
  );
}