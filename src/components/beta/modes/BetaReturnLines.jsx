import React from "react";
import BetaSaleLine from "@/components/beta/modes/BetaSaleLine";

// The lines of the looked-up sale on the beta Returns screen.
export default function BetaReturnLines({ flow }) {
  return flow.items.map((item, i) => {
    const full = flow.isItemFullyRefunded(item);
    const gift = item.payment_method === "giftcard";
    const flagged = flow.isItemExpired(i) && !flow.overrideOperator;
    const checked = flow.selectedItems[i] !== undefined;
    const already = flow.refundedQty[item.sku] || 0;
    const left = flow.remainingQty(item);
    const serial = flow.verifiedSerials[i];
    const note = gift ? "Refund not allowed"
      : full ? `All ${item.qty} returned`
      : flagged ? "Past return period"
      : already > 0 ? `${already} of ${item.qty} returned, ${left} left`
      : `Qty ${item.qty}`;
    return (
      <BetaSaleLine
        key={i}
        name={item.name}
        each={item.price?.toFixed(2)}
        note={serial ? `${note} · SN ${serial}` : note}
        noteTone={gift || flagged ? "text-critical" : already > 0 && !full ? "text-warning" : "text-muted-foreground"}
        checked={checked}
        blocked={full || gift}
        flagged={flagged}
        qty={flow.selectedItems[i]}
        onToggle={() => flow.toggleItem(i, item)}
        onMinus={() => flow.setReturnQty(i, (flow.selectedItems[i] || 1) - 1, item)}
        onPlus={() => flow.setReturnQty(i, (flow.selectedItems[i] || 1) + 1, item)}
        amount={full ? null : ((checked ? flow.selectedItems[i] : left) * item.price).toFixed(2)}
      />
    );
  });
}