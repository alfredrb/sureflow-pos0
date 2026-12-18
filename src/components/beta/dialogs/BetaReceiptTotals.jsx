import React from "react";
import BetaReceiptRow from "@/components/beta/dialogs/BetaReceiptRow";

// Totals and tenders on the on-screen receipt. A split sale lists every tender applied;
// a single cash tender shows what was handed over and the change.
export default function BetaReceiptTotals({ receipt }) {
  const tenders = receipt.tenders || [];
  return (
    <>
      <div className="space-y-1 py-2">
        <BetaReceiptRow label="Subtotal" amount={receipt.subtotal} />
        <BetaReceiptRow label="Tax" amount={receipt.tax} />
        <div className="border-t border-border pt-1">
          <BetaReceiptRow label="TOTAL" amount={receipt.total} bold />
        </div>
        {receipt.rewardsApplied > 0 && (
          <>
            <BetaReceiptRow label="Rewards credit" amount={receipt.rewardsApplied} minus />
            <BetaReceiptRow label="Amount due" amount={receipt.total - receipt.rewardsApplied} bold />
          </>
        )}
      </div>
      {tenders.length > 1 ? (
        <div className="space-y-1 border-t border-border py-2">
          {tenders.map((t, i) => (
            <BetaReceiptRow key={i} label={String(t.method).replace("_", " ").toUpperCase()} amount={t.amount} />
          ))}
          {receipt.changeDue > 0 && <BetaReceiptRow label="Change" amount={receipt.changeDue} bold />}
        </div>
      ) : receipt.paymentMethod === "cash" && (
        <div className="space-y-1 border-t border-border py-2">
          <BetaReceiptRow label="Tendered" amount={receipt.amountTendered} />
          <BetaReceiptRow label="Change" amount={receipt.changeDue} bold />
        </div>
      )}
    </>
  );
}