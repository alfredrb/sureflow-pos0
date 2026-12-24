import { useState, useEffect } from "react";
import { base44 } from "@/api/data";
import { printReceipt } from "@/lib/printReceipt";
import { buildPanelReceiptProps } from "@/lib/posReceiptContext";
import { normalizeTxId } from "@/lib/txLookupId";
import { toSaleLine } from "@/lib/saleLines";
import { betaStamp } from "@/lib/betaLane";
import { storeStamp } from "@/lib/laneStore";
import { associateReturnStamp } from "@/lib/associateDiscount";
import { markSerialReturned, recordSerializedSales, itemHasSerials, isSerialSoldForSku, verifySerialInStock } from "@/lib/serialUtils";

// The item exchange flow: look up the sale, pick what comes back and what goes out,
// work out the difference with tax both ways, write the exchange and print the slip.
// One copy of the rules, shared by the standard Exchange panel and the beta Exchange screen.
export default function useExchangeFlow({ operator, products, loadData, toast, onPreviewChange, onRegisterLookup }) {
  const [txId, setTxId] = useState("");
  const [origTx, setOrigTx] = useState(null);
  const [searching, setSearching] = useState(false);
  // returnItems: { [index]: qty } — items being returned
  const [returnSel, setReturnSel] = useState({});
  // replaceItems: products to give the customer in exchange
  const [replaceCart, setReplaceCart] = useState([]);
  const [itemSearch, setItemSearch] = useState("");
  const [step, setStep] = useState("lookup"); // "lookup" | "select"
  const [returnSerialVerify, setReturnSerialVerify] = useState(null); // { index }
  const [replaceSerialCapture, setReplaceSerialCapture] = useState(null); // { product }
  const [verifiedReturnSerials, setVerifiedReturnSerials] = useState({}); // { [index]: serial }

  const lookUp = async (idOverride) => {
    const lookupId = normalizeTxId(typeof idOverride === "string" ? idOverride : txId);
    if (!lookupId) return;
    setTxId(lookupId);
    setSearching(true);
    setOrigTx(null); setReturnSel({}); setReplaceCart([]);
    // Allow looking up completed OR partially-refunded (still "completed") transactions
    const valid = await base44.entities.Transaction.filter({ transaction_id: lookupId, status: "completed" });
    if (valid.length === 0) toast({ title: "Not Found", description: "No eligible transaction with that ID", variant: "destructive" });
    else { setOrigTx(valid[0]); setStep("select"); }
    setSearching(false);
  };

  const refundedQty = origTx?.refunded_qty || {};
  const remainingQty = (item) => item.qty - (refundedQty[item.sku] || 0);
  const isFullyRefunded = (item) => remainingQty(item) <= 0;
  const isSerializedProduct = (item) => {
    const prod = products.find(p => p.sku === item.sku);
    return !!(prod?.serialized) || itemHasSerials(item);
  };

  const toggleReturn = (i, item) => {
    if (isFullyRefunded(item)) return;
    if (item.payment_method === "giftcard") return; // gift cards non-refundable
    if (isSerializedProduct(item)) {
      setReturnSerialVerify({ index: i });
      return;
    }
    setReturnSel(prev => {
      if (prev[i] !== undefined) { const n = { ...prev }; delete n[i]; return n; }
      return { ...prev, [i]: remainingQty(item) };
    });
  };

  const verifyReturnSerial = async (serial) => {
    const idx = returnSerialVerify?.index;
    if (idx == null) return false;
    const item = origItems[idx];
    const s = (serial || "").toUpperCase();
    if ((item?.serial_numbers || []).some(x => (x || "").toUpperCase() === s)) return true;
    return await isSerialSoldForSku(item.sku, s);
  };

  const onReturnSerialVerified = (serial) => {
    const idx = returnSerialVerify?.index;
    setReturnSerialVerify(null);
    if (idx == null) return;
    setVerifiedReturnSerials(prev => ({ ...prev, [idx]: serial }));
    setReturnSel(prev => ({ ...prev, [idx]: 1 }));
  };

  const setReturnQty = (i, qty, item) => {
    const max = remainingQty(item);
    setReturnSel(prev => ({ ...prev, [i]: Math.min(Math.max(1, parseInt(qty) || 1), max) }));
  };

  const addReplace = (product) => {
    if (product.serialized) {
      setReplaceSerialCapture({ product });
      return;
    }
    setReplaceCart(prev => {
      const ex = prev.find(i => i.sku === product.sku && !i.serialized);
      if (ex) return prev.map(i => i.sku === product.sku ? { ...i, qty: i.qty + 1, total: +(( i.qty + 1) * i.price).toFixed(2) } : i);
      return [...prev, { sku: product.sku, name: product.name, price: product.price, qty: 1, total: product.price, tax_rate: product.tax_rate || 0 }];
    });
  };

  const onReplaceSerialCaptured = async (serials) => {
    const prod = replaceSerialCapture?.product;
    const sn = serials[0];
    if (prod && sn) {
      if (replaceCart.some(i => i.sku === prod.sku && (i.serial_numbers || []).includes(sn))) {
        toast({ title: "Duplicate Serial", description: "That serial is already in this exchange.", variant: "destructive" });
        setReplaceSerialCapture(null);
        return;
      }
      const check = await verifySerialInStock(prod.sku, sn);
      if (!check.ok) {
        toast({ title: "Serial Not Verified", description: check.reason, variant: "destructive" });
        setReplaceSerialCapture(null);
        return;
      }
      setReplaceCart(prev => [...prev, { sku: prod.sku, name: prod.name, price: prod.price, qty: 1, total: prod.price, tax_rate: prod.tax_rate || 0, serialized: true, serial_numbers: [sn] }]);
    }
    setReplaceSerialCapture(null);
  };

  const removeReplace = (key) => setReplaceCart(prev => prev.filter(i => (i.serial_numbers?.[0] || i.sku) !== key));

  const origItems = origTx?.items || [];
  const returnedItems = origItems.filter((_, i) => returnSel[i] !== undefined).map(item => {
    const idx = origItems.indexOf(item);
    const qty = returnSel[idx];
    return { ...item, qty, total: +(qty * item.price).toFixed(2) };
  });
  const returnValue = returnedItems.reduce((s, i) => s + i.total, 0);
  const replaceValue = replaceCart.reduce((s, i) => s + i.total, 0);
  // Tax follows the goods both ways: tax charged on the replacements, less the tax
  // originally charged on the items coming back (rate persisted on the sale line).
  const returnTax = +returnedItems.reduce((s, i) => s + i.total * ((i.tax_rate || 0) / 100), 0).toFixed(2);
  const replaceTax = +replaceCart.reduce((s, i) => s + i.total * ((i.tax_rate || 0) / 100), 0).toFixed(2);
  const netTax = +(replaceTax - returnTax).toFixed(2);
  const diff = +((replaceValue + replaceTax) - (returnValue + returnTax)).toFixed(2);

  // Notify parent of exchange preview
  useEffect(() => {
    if (returnedItems.length > 0 || replaceCart.length > 0) {
      onPreviewChange({ returnedItems, replaceCart, returnValue, replaceValue, returnTax, replaceTax, netTax, diff, type: "exchange" });
    } else {
      onPreviewChange(null);
    }
  }, [returnedItems.length, replaceCart.length, diff]);

  const filteredProducts = products.filter(p =>
    !itemSearch || p.name.toLowerCase().includes(itemSearch.toLowerCase()) || p.sku.includes(itemSearch)
  );

  const confirmExchange = async () => {
    if (returnedItems.length === 0 || replaceCart.length === 0) {
      toast({ title: "Incomplete", description: "Select items to return and replacement items", variant: "destructive" }); return;
    }
    const exTxId = "EXC-" + Date.now().toString(36).toUpperCase();
    await base44.entities.Transaction.create({
      transaction_id: exTxId,
      operator_id: operator.operator_id,
      operator_name: operator.full_name,
      register_id: sessionStorage.getItem("pos_register_num") || "REG-001",
      items: replaceCart.map(toSaleLine),
      subtotal: replaceValue,
      tax: netTax,
      total: diff,
      payment_method: origTx.payment_method,
      status: "completed",
      refund_type: "exchange",
      ...betaStamp(),
      ...storeStamp(),
      // Gives the associate discount on the items coming back to the month it was used in.
      ...associateReturnStamp(origTx, returnedItems),
      amount_tendered: Math.max(0, diff),
      change_due: diff < 0 ? Math.abs(diff) : 0
    });
    recordSerializedSales({ items: replaceCart, transactionId: exTxId, operator, storeId: sessionStorage.getItem("pos_store_id") || "" }).catch(() => {});
    // Track exchanged quantities the same way as refunds
    const newRefundedQty = { ...refundedQty };
    returnedItems.forEach(ri => { newRefundedQty[ri.sku] = (newRefundedQty[ri.sku] || 0) + ri.qty; });
    const allExchanged = origItems.every(item => (newRefundedQty[item.sku] || 0) >= item.qty);
    await base44.entities.Transaction.update(origTx.id, {
      refund_type: "exchange",
      refunded_qty: newRefundedQty,
      status: allExchanged ? "exchanged" : "completed"
    });
    for (const ri of returnedItems) {
      const idx = origItems.indexOf(ri);
      const serial = verifiedReturnSerials[idx];
      if (serial) { try { await markSerialReturned(ri.sku, serial, { returnTransactionId: exTxId, exchanged: true }); } catch {} }
    }
    // Print the exchange slip on the same 42-column formatter used for sales.
    printReceipt(buildPanelReceiptProps({
      operator,
      docType: "exchange",
      transactionId: exTxId,
      items: replaceCart,
      subtotal: replaceValue,
      tax: netTax,
      total: diff,
      paymentMethod: origTx.payment_method,
      amountTendered: Math.max(0, diff),
      changeDue: diff < 0 ? Math.abs(diff) : 0,
      openDrawer: diff !== 0 && origTx.payment_method === "cash",
    }));

    const msg = diff > 0 ? `Customer owes $${diff.toFixed(2)}` : diff < 0 ? `Refund $${Math.abs(diff).toFixed(2)} to customer` : "Even exchange";
    toast({ title: "Exchange Processed", description: `${exTxId} — ${msg}` });
    setTxId(""); setOrigTx(null); setReturnSel({}); setReplaceCart([]); setVerifiedReturnSerials({}); setStep("lookup");
    onPreviewChange(null);
    loadData();
  };

  // Keying a transaction number on the operator prompt line + Enter looks it up.
  useEffect(() => {
    onRegisterLookup?.((code) => lookUp(code));
  }, [onRegisterLookup]);

  const reset = () => { setTxId(""); setOrigTx(null); setReturnSel({}); setReplaceCart([]); setVerifiedReturnSerials({}); setStep("lookup"); onPreviewChange(null); };

  return {
    txId, setTxId, origTx, searching, returnSel, replaceCart, itemSearch, setItemSearch, step,
    returnSerialVerify, setReturnSerialVerify, replaceSerialCapture, setReplaceSerialCapture, verifiedReturnSerials,
    lookUp, refundedQty, remainingQty, isFullyRefunded, isSerializedProduct, toggleReturn,
    verifyReturnSerial, onReturnSerialVerified, setReturnQty, addReplace, onReplaceSerialCaptured, removeReplace,
    origItems, returnedItems, returnValue, replaceValue, returnTax, replaceTax, netTax, diff,
    filteredProducts, confirmExchange, reset,
  };
}