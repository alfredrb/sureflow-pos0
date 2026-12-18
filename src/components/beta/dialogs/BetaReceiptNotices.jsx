import React from "react";

const box = "rounded-md border border-border px-3 py-2";

// What the cashier has to keep in mind about this sale: gift cards on it, a tax
// exemption, and the loyalty member's rewards.
export default function BetaReceiptNotices({ receipt, taxExempt }) {
  const member = receipt.loyaltyMember;
  return (
    <div className="mt-4 space-y-3 text-sm">
      {receipt.items.some(i => i.is_giftcard) && (
        <p className="rounded-md bg-warning px-3 py-2 text-warning-foreground">
          Gift cards are not refundable and cannot be exchanged for cash or credit.
        </p>
      )}
      {taxExempt && (
        <div className={box}>
          <p className="font-semibold">Tax exempt: {taxExempt.name}</p>
          <p className="text-muted-foreground">
            {taxExempt.tax_exempt_id} · {taxExempt.exemption_type}{taxExempt.tax_id_number ? ` · Tax ID ${taxExempt.tax_id_number}` : ""}
          </p>
          <p className="text-muted-foreground">
            {[taxExempt.address_street, taxExempt.address_city, taxExempt.address_state, taxExempt.address_zip].filter(Boolean).join(", ")}
          </p>
        </div>
      )}
      {member && (
        <div className={box}>
          <p className="font-semibold">Loyalty member: {member.name}</p>
          <p className="text-muted-foreground">{member.loyalty_id}</p>
          <p className="text-muted-foreground">Earned this visit: ${receipt.rewardsEarned.toFixed(2)}</p>
          <p className="font-medium">
            Remaining balance: ${receipt.newBalance != null ? receipt.newBalance.toFixed(2) : (member.rewards_balance || 0).toFixed(2)}
          </p>
        </div>
      )}
    </div>
  );
}