import React from "react";
import BetaNumberPrompt from "@/components/beta/dialogs/BetaNumberPrompt";
import useLastValue from "@/hooks/useLastValue";

// Quantity for the last item rung up, and a new price for one line of the sale.
export default function BetaQtyPricePrompts({ lane }) {
  const last = lane.cart[lane.cart.length - 1];
  const priced = useLastValue(lane.cart.find(i => i.sku === lane.priceEditSku));
  const closePrice = () => { lane.setPriceEditSku(null); lane.setPriceEditValue(""); };

  return (
    <>
      <BetaNumberPrompt
        open={lane.qtyDialog}
        onClose={() => lane.setQtyDialog(false)}
        title="Set quantity"
        description={last ? `How many of ${last.name}?` : "There is no item in the sale to change."}
        label="Quantity"
        maxLength={4}
        value={lane.qtyValue}
        setValue={lane.setQtyValue}
        canSubmit={!!last && parseInt(lane.qtyValue) > 0}
        onSubmit={lane.applyQty}
      />
      <BetaNumberPrompt
        open={lane.priceEditSku !== null}
        onClose={closePrice}
        title="Change item price"
        description={priced ? `New price for ${priced.name}.` : undefined}
        label="Price"
        decimal
        value={lane.priceEditValue}
        setValue={lane.setPriceEditValue}
        canSubmit={!isNaN(parseFloat(lane.priceEditValue))}
        onSubmit={lane.applyPriceEdit}
      />
    </>
  );
}