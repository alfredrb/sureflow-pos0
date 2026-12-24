import { useState, useEffect } from "react";
import { base44 } from "@/api/data";
import { verifyPinOnly } from "@/lib/operatorAuth";
import { printReceipt } from "@/lib/printReceipt";
import { buildPanelReceiptProps } from "@/lib/posReceiptContext";
import { normalizeTxId } from "@/lib/txLookupId";
import { markSerialReturned, itemHasSerials, isSerialSoldForSku } from "@/lib/serialUtils";
import { betaStamp } from "@/lib/betaLane";
import { storeStamp } from "@/lib/laneStore";
import { associateReturnStamp } from "@/lib/associateDiscount";

// The receipt return flow: look up the sale, pick the lines coming back, enforce the
// return period, restock or send to Claims, write the refund and print the slip.
// One copy of the rules, shared by the standard Returns panel and the beta Returns screen.
export default function useReturnFlow({ operator, products, loadData, toast, onPreviewChange, onRegisterLookup }) {
  const [returnTxId, setReturnTxId] = useState("");
  const [returnTransaction, setReturnTransaction] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selectedItems, setSelectedItems] = useState({}); // { [index]: returnQty }
  // Override flow
  const [overrideDialog, setOverrideDialog] = useState(false);
  const [overridePin, setOverridePin] = useState("");
  const [overrideError, setOverrideError] = useState("");
  const [overrideOperator, setOverrideOperator] = useState(null); // set after successful override
  const [expiredItems, setExpiredItems] = useState([]); // indices of items past return period
  const [returnMode, setReturnMode] = useState("receipt"); // "receipt" | "no_receipt" | "manager_override"
  const [reasonOpen, setReasonOpen] = useState(false);
  const [itemDecisions, setItemDecisions] = useState({}); // { [index]: { reason, restockable } }
  const [pendingItem, setPendingItem] = useState(null);
  const [serialVerify, setSerialVerify] = useState(null); // { index, mode }
  const [verifiedSerials, setVerifiedSerials] = useState({}); // { [index]: serial }

  const lookUp = async (idOverride) => {
    const lookupId = normalizeTxId(typeof idOverride === "string" ? idOverride : returnTxId);
    if (!lookupId) return;
    setReturnTxId(lookupId);
    setSearching(true);
    setReturnTransaction(null);
    setSelectedItems({});
    setOverrideOperator(null);
    setExpiredItems([]);
    const results = await base44.entities.Transaction.filter({ transaction_id: lookupId });
    if (results.length === 0) {
      toast({ title: "Not Found", description: "No transaction with that ID", variant: "destructive" });
    } else {
      const tx = results[0];
      if (tx.status === "voided") {
        toast({ title: "Transaction Voided", description: "This transaction was voided and is not eligible for a return.", variant: "destructive" });
      } else if (tx.status !== "completed" && tx.status !== "refunded") {
        toast({ title: "Not Eligible", description: `This transaction has status "${tx.status}" and cannot be returned.`, variant: "destructive" });
      } else {
        // Check which items are past their return period
        const txDate = new Date(tx.created_date);
        const now = new Date();
        const daysSinceTx = (now - txDate) / (1000 * 60 * 60 * 24);
        const expired = [];
        (tx.items || []).forEach((item, i) => {
          const prod = products.find(p => p.sku === item.sku);
          if (prod && prod.return_period_days && prod.return_period_days > 0) {
            if (daysSinceTx > prod.return_period_days) expired.push(i);
          }
        });
        setExpiredItems(expired);
        setReturnTransaction(tx);
      }
    }
    setSearching(false);
  };

  // refunded_qty: { [sku]: qty already refunded }
  const refundedQty = returnTransaction?.refunded_qty || {};

  // How many of this item can still be returned
  const remainingQty = (item) => item.qty - (refundedQty[item.sku] || 0);
  const isItemFullyRefunded = (item) => remainingQty(item) <= 0;
  const isItemExpired = (i) => expiredItems.includes(i);
  const isSerializedProduct = (item) => {
    const prod = products.find(p => p.sku === item.sku);
    return !!(prod?.serialized) || itemHasSerials(item);
  };

  const toggleItem = (i, item) => {
    if (isItemFullyRefunded(item)) return; // blocked
    if (item.payment_method === "giftcard") return; // gift cards non-refundable
    if (isItemExpired(i) && !overrideOperator) {
      setOverrideDialog(true);
      return;
    }
    if (selectedItems[i] !== undefined) {
      // deselect — also drop the stored reason/restock decision and any verified serial
      setSelectedItems(prev => { const n = { ...prev }; delete n[i]; return n; });
      setItemDecisions(prev => { const n = { ...prev }; delete n[i]; return n; });
      setVerifiedSerials(prev => { const n = { ...prev }; delete n[i]; return n; });
    } else {
      // selecting — serialized items must have their serial verified against the LP Serialized Sold Records first
      if (isSerializedProduct(item)) {
        setSerialVerify({ index: i, mode: "inventory" });
        return;
      }
      // prompt for return reason and restock decision first
      setPendingItem(i);
      setReasonOpen(true);
    }
  };

  const verifyReturnSerial = async (serial) => {
    const idx = serialVerify?.index;
    if (idx == null) return false;
    const item = items[idx];
    const s = (serial || "").toUpperCase();
    if ((item?.serial_numbers || []).some(x => (x || "").toUpperCase() === s)) return true;
    return await isSerialSoldForSku(item.sku, s);
  };

  const onSerialVerified = (serial) => {
    const idx = serialVerify?.index;
    setSerialVerify(null);
    if (idx == null) return;
    setVerifiedSerials(prev => ({ ...prev, [idx]: serial }));
    setPendingItem(idx);
    setReasonOpen(true);
  };

  const setReturnQty = (i, qty, item) => {
    const max = remainingQty(item);
    const val = Math.min(Math.max(1, parseInt(qty) || 1), max);
    setSelectedItems(prev => ({ ...prev, [i]: val }));
  };

  const handleOverrideSubmit = async () => {
    setOverrideError("");
    const sup = (await verifyPinOnly(overridePin, ["csm", "manager"])).operator;
    if (!sup) {
      setOverrideError("Invalid PIN or insufficient role (CSM/Manager required)");
      return;
    }
    setOverrideOperator(sup);
    setOverrideDialog(false);
    setOverridePin("");
    toast({ title: "Override Granted", description: `${sup.full_name} approved the return period override` });
  };

  const items = returnTransaction?.items || [];
  const selectedCount = Object.keys(selectedItems).length;
  const returnItems = items.filter((_, i) => selectedItems[i] !== undefined).map((item, _, arr) => {
    const origIdx = items.indexOf(item);
    const qty = selectedItems[origIdx];
    const total = +(qty * item.price).toFixed(2);
    return { ...item, qty, total };
  });
  const returnSubtotal = returnItems.reduce((s, i) => s + i.total, 0);
  // Older sales didn't store tax_rate on the line item — fall back to the product's
  // current rate so the tax charged is still refunded.
  const rateFor = (i) => i.tax_rate ?? products.find(p => p.sku === i.sku)?.tax_rate ?? 0;
  const returnTax = +returnItems.reduce((s, i) => s + (i.total * (rateFor(i) / 100)), 0).toFixed(2);
  const returnTotal = +(returnSubtotal + returnTax).toFixed(2);

  // Keying a transaction number on the operator prompt line and pressing Enter
  // runs the same Look Up Transaction as the on-screen field.
  useEffect(() => {
    onRegisterLookup?.((code) => { setReturnMode("receipt"); lookUp(code); });
  }, [onRegisterLookup]);

  // Notify parent of preview state
  useEffect(() => {
    onPreviewChange({ items: returnItems, subtotal: returnSubtotal, tax: returnTax, total: returnTotal, type: "return" });
  }, [returnItems.length, returnTotal]);

  // An item is "returnable" if it still has qty remaining
  const returnableItems = items.filter(item => !isItemFullyRefunded(item));
  // Partial if not all returnable items are selected, or selected qty < remaining qty for any item
  const isPartial = selectedCount > 0 && (
    selectedCount < returnableItems.length ||
    returnItems.some(ri => {
      const origItem = items.find(it => it.sku === ri.sku);
      return origItem && ri.qty < remainingQty(origItem);
    })
  );

  const confirmReturn = () => {
    if (selectedCount === 0) { toast({ title: "No items selected", variant: "destructive" }); return; }
    const decisions = returnItems.map(ri => {
      const origIdx = items.indexOf(ri);
      const d = itemDecisions[origIdx] || {};
      return { sku: ri.sku, name: ri.name, qty: ri.qty, price: ri.price, reason: d.reason || "Other", restockable: d.restockable === true, serial: verifiedSerials[origIdx] || null };
    });
    completeReturn(decisions);
  };

  const onItemReasonComplete = (decisions) => {
    const d = decisions[0];
    if (!d || pendingItem === null) { setReasonOpen(false); setPendingItem(null); return; }
    setItemDecisions(prev => ({ ...prev, [pendingItem]: { reason: d.reason, restockable: d.restockable } }));
    const item = items[pendingItem];
    setSelectedItems(prev => ({ ...prev, [pendingItem]: isSerializedProduct(item) ? 1 : remainingQty(item) }));
    setReasonOpen(false);
    setPendingItem(null);
  };

  const onItemReasonClose = () => {
    setReasonOpen(false);
    setPendingItem(null);
  };

  const completeReturn = async (decisions) => {
    setReasonOpen(false);
    if (returnItems.length === 0) { toast({ title: "No items selected", variant: "destructive" }); return; }
    const txId = "RET-" + Date.now().toString(36).toUpperCase();

    // Restock items flagged restockable, send the rest to Claims
    let restocked = 0, claimed = 0;
    for (const d of decisions) {
      const prod = products.find(p => p.sku === d.sku);
      if (d.restockable) {
        if (prod) { try { await base44.functions.invoke("adjustStock", { transaction_id: returnTransaction.transaction_id, reason: "return", adjustments: [{ sku: prod.sku, delta: d.qty }] }); restocked += d.qty; } catch {} }
      } else {
        const unit_cost = prod?.cost || 0;
        try { await base44.entities.Claim.create({ sku: d.sku, name: d.name, qty: d.qty, unit_cost, total_cost: +(unit_cost * d.qty).toFixed(2), reason: d.reason, condition: "pending", disposition: "pending", status: "open", transaction_id: txId, operator_name: operator.full_name, operator_id: operator.operator_id, date_created: new Date().toISOString(), profit_loss_recorded: false }); claimed += 1; } catch {}
      }
    }

    // Build updated refunded_qty map
    const newRefundedQty = { ...refundedQty };
    returnItems.forEach(ri => {
      newRefundedQty[ri.sku] = (newRefundedQty[ri.sku] || 0) + ri.qty;
    });

    // All refunded if every item's total qty is covered
    const allRefunded = items.every(item => (newRefundedQty[item.sku] || 0) >= item.qty);

    await base44.entities.Transaction.create({
      transaction_id: txId,
      operator_id: operator.operator_id,
      operator_name: operator.full_name,
      register_id: sessionStorage.getItem("pos_register_num") || "REG-001",
      items: returnItems,
      subtotal: returnSubtotal,
      tax: returnTax,
      total: returnTotal,
      payment_method: returnTransaction.payment_method,
      status: "refunded",
      refund_type: isPartial ? "partial" : "total",
      amount_tendered: returnTotal,
      change_due: 0,
      ...betaStamp(),
      ...storeStamp(),
      // Gives the associate discount on these items back to the month it was used in.
      ...associateReturnStamp(returnTransaction, returnItems),
      ...(overrideOperator ? { override_operator_id: overrideOperator.operator_id, override_operator_name: overrideOperator.full_name } : {})
    });

    await base44.entities.Transaction.update(returnTransaction.id, {
      status: allRefunded ? "refunded" : "completed",
      refund_type: isPartial ? "partial" : "total",
      refunded_qty: newRefundedQty,
      ...(overrideOperator ? { override_operator_id: overrideOperator.operator_id, override_operator_name: overrideOperator.full_name } : {})
    });

    for (const d of decisions) {
      if (d.serial) { try { await markSerialReturned(d.sku, d.serial, { returnTransactionId: txId }); } catch {} }
    }

    // Print the refund slip on the same 42-column formatter used for sales.
    printReceipt(buildPanelReceiptProps({
      operator,
      docType: "return",
      transactionId: txId,
      items: returnItems,
      subtotal: returnSubtotal,
      tax: returnTax,
      total: returnTotal,
      paymentMethod: returnTransaction.payment_method,
      amountTendered: returnTotal,
      changeDue: 0,
      openDrawer: returnTransaction.payment_method === "cash",
    }));

    toast({ title: `${isPartial ? "Partial" : "Total"} Return Processed`, description: `${txId} — $${returnTotal.toFixed(2)} returned · ${restocked} restocked · ${claimed} to Claims` });
    setReturnTxId(""); setReturnTransaction(null); setSelectedItems({}); setOverrideOperator(null); setExpiredItems([]); setVerifiedSerials({}); setItemDecisions({});
    onPreviewChange(null);
    loadData();
  };

  // Switching the return type, or backing out of a looked-up sale, clears the work in progress.
  const selectMode = (m) => { setReturnMode(m); setReturnTransaction(null); setSelectedItems({}); setOverrideOperator(null); setExpiredItems([]); onPreviewChange(null); };
  const cancel = () => { setReturnTxId(""); setReturnTransaction(null); setSelectedItems({}); setOverrideOperator(null); setExpiredItems([]); onPreviewChange(null); };

  return {
    returnTxId, setReturnTxId, returnTransaction, setReturnTransaction, searching, selectedItems, setSelectedItems,
    overrideDialog, setOverrideDialog, overridePin, setOverridePin, overrideError, setOverrideError,
    overrideOperator, setOverrideOperator, expiredItems, setExpiredItems, returnMode, setReturnMode,
    reasonOpen, pendingItem, serialVerify, setSerialVerify, verifiedSerials,
    lookUp, refundedQty, remainingQty, isItemFullyRefunded, isItemExpired, isSerializedProduct,
    toggleItem, verifyReturnSerial, onSerialVerified, setReturnQty, handleOverrideSubmit,
    items, selectedCount, returnSubtotal, returnTax, returnTotal, isPartial,
    confirmReturn, onItemReasonComplete, onItemReasonClose, selectMode, cancel,
  };
}