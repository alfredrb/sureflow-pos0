import React from "react";
import BetaSaleLine from "@/components/beta/modes/BetaSaleLine";

// The lines of the original sale on the beta Exchange screen.
export default function BetaExchangeLines({ flow }) {
  return flow.origItems.map((item, i) => {
    const full = flow.isFullyRefunded(item);
    const gift = item.payment_method === "giftcard";
    const checked = flow.returnSel[i] !== undefined;
    const already = flow.refundedQty[item.sku] || 0;
    const left = flow.remainingQty(item);
    const serial = flow.verifiedReturnSerials[i];
    const note = gift ? "Refund not allowed"
      : full ? "Already refunded"
      : already > 0 ? `${already} refunded, ${left} left`
      : `Qty ${item.qty}`;
    return (
      <BetaSaleLine
        key={i}
        name={item.name}
        each={item.price?.toFixed(2)}
        note={serial ? `${note} · SN ${serial}` : note}
        noteTone={gift ? "text-critical" : already > 0 && !full ? "text-warning" : "text-muted-foreground"}
        checked={checked}
        blocked={full || gift}
        qty={flow.returnSel[i]}
        canStep={!flow.isSerializedProduct(item)}
        onToggle={() => flow.toggleReturn(i, item)}
        onMinus={() => flow.setReturnQty(i, flow.returnSel[i] - 1, item)}
        onPlus={() => flow.setReturnQty(i, flow.returnSel[i] + 1, item)}
        amount={full ? null : ((checked ? flow.returnSel[i] : left) * item.price).toFixed(2)}
      />
    );
  });
}