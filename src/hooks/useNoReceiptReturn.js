import { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/data";
import { verifyPinOnly } from "@/lib/operatorAuth";
import { isSerialSoldForSku, markSerialReturned } from "@/lib/serialUtils";
import { noReceiptMode } from "@/lib/noReceiptModes";
import { betaStamp } from "@/lib/betaLane";
import { storeStamp } from "@/lib/laneStore";
import { makeGiftCardNumber, buildReceiptHTML, printDoc } from "@/lib/noReceiptSlip";

// The no-receipt return flows: who has to authorize, the customer ID check and return
// limit, the items coming back, and the refund to a new gift card. One copy of the
// rules, shared by the standard register and the beta register.
export default function useNoReceiptReturn({ mode, operator, products, loadData, toast, onPreviewChange }) {
  const cfg = noReceiptMode(mode);
  // Every authorized flow (manager override, CSM override, no-ID) is recorded and
  // audited the same way as the original Manager Override Return.
  const isManager = !!cfg.authRole;
  const needsCustomerId = cfg.requiresCustomerId;
  const THEME = cfg.theme;

  const [store, setStore] = useState(null);
  const [managerAuth, setManagerAuth] = useState(null);
  const [managerPin, setManagerPin] = useState("");
  const [managerError, setManagerError] = useState("");
  const [authorizing, setAuthorizing] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [customerVerified, setCustomerVerified] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [customerRec, setCustomerRec] = useState(null);
  const [posWarn, setPosWarn] = useState("");
  const [returnItems, setReturnItems] = useState([]);
  const [itemSearch, setItemSearch] = useState("");
  const [processing, setProcessing] = useState(false);
  const [serialVerify, setSerialVerify] = useState(null); // { product }

  useEffect(() => {
    base44.entities.StoreSettings.list().then(s => { if (s[0]) setStore(s[0]); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (returnItems.length === 0) { onPreviewChange(null); return; }
    const sub = returnItems.reduce((s, i) => s + i.total, 0);
    const tx = returnItems.reduce((s, i) => s + (i.total * ((i.tax_rate || 0) / 100)), 0);
    onPreviewChange({ items: returnItems, subtotal: sub, tax: tx, total: +(sub + tx).toFixed(2), type: "return" });
  }, [returnItems]);

  const authorizeManager = async () => {
    setManagerError("");
    setAuthorizing(true);
    try {
      const mgr = (await verifyPinOnly(managerPin, cfg.authRoles)).operator;
      if (!mgr) { setManagerError(cfg.authRole === "manager" ? "Invalid PIN — Manager required" : "Invalid PIN — CSM or Manager required"); setAuthorizing(false); return; }
      setManagerAuth(mgr);
      setManagerPin("");
      toast({ title: "Authorized", description: `${mgr.full_name} approved the ${cfg.title.toLowerCase()}` });
    } catch (e) { setManagerError("Authorization failed"); }
    setAuthorizing(false);
  };

  const lookupCustomer = async () => {
    if (!customerId.trim()) return;
    setBlocked(false);
    setPosWarn("");
    try {
      const records = await base44.entities.NoReceiptCustomer.filter({ customer_id: customerId.trim() });
      const rec = records[0];
      const registerId = sessionStorage.getItem("pos_register_num") || "REG-001";
      const lim = store?.no_receipt_return_limit || 0;
      const used = rec?.return_count || 0;
      if (rec && rec.disabled) {
        setBlockReason("is disabled from making no-receipt returns.");
        setBlocked(true);
        base44.entities.RegisterLog.create({
          event_type: "override",
          operator_id: operator.operator_id,
          operator_name: operator.full_name,
          operator_role: operator.role,
          register_id: registerId,
          detail: `No-receipt return BLOCKED — Customer ID ${customerId.trim()} is disabled from no-receipt returns`,
        });
        printDoc(buildReceiptHTML({ store, txId: "DENIED-" + Date.now().toString(36).toUpperCase(), operatorName: operator.full_name, registerName: registerId, items: [], subtotal: 0, tax: 0, total: 0, paymentMethod: "", customerId: customerId.trim(), mode, managerName: managerAuth?.full_name, refusal: true }));
        toast({ title: "Customer Blocked", description: "Receipt printed — customer cannot make no-receipt returns. See manager.", variant: "destructive" });
        return;
      }
      if (lim > 0 && used >= lim) {
        setBlockReason(`has reached the no-receipt return limit (${used} of ${lim} used).`);
        setBlocked(true);
        base44.entities.RegisterLog.create({
          event_type: "override",
          operator_id: operator.operator_id,
          operator_name: operator.full_name,
          operator_role: operator.role,
          register_id: registerId,
          detail: `No-receipt return BLOCKED — Customer ID ${customerId.trim()} reached the return limit (${used}/${lim})`,
        });
        printDoc(buildReceiptHTML({ store, txId: "DENIED-" + Date.now().toString(36).toUpperCase(), operatorName: operator.full_name, registerName: registerId, items: [], subtotal: 0, tax: 0, total: 0, paymentMethod: "", customerId: customerId.trim(), mode, managerName: managerAuth?.full_name, refusal: true, denialReason: `Return limit reached (${used}/${lim}).` }));
        toast({ title: "Return Limit Reached", description: "Customer has hit the no-receipt return limit. See manager.", variant: "destructive" });
        return;
      }
      setCustomerRec(rec || null);
      if (lim > 0 && used >= Math.ceil(0.75 * lim)) {
        setPosWarn(`High-risk customer: ${used} of ${lim} no-receipt returns used (75%+). They will be cut off soon.`);
      } else {
        setPosWarn("");
      }
      setCustomerVerified(true);
    } catch (e) {
      toast({ title: "Error", description: "Could not verify customer", variant: "destructive" });
    }
  };

  const matchedProducts = useMemo(() => {
    if (!itemSearch.trim()) return [];
    const q = itemSearch.toLowerCase();
    return products.filter(p => p.name.toLowerCase().includes(q) || p.sku.includes(itemSearch)).slice(0, 6);
  }, [itemSearch, products]);

  const addItem = (prod) => {
    if (prod.serialized) {
      setSerialVerify({ product: prod });
      return;
    }
    const existing = returnItems.find(i => i.sku === prod.sku);
    if (existing) {
      setReturnItems(prev => prev.map(i => i.sku === prod.sku ? { ...i, qty: i.qty + 1, total: +((i.qty + 1) * i.price).toFixed(2) } : i));
    } else {
      setReturnItems(prev => [...prev, { sku: prod.sku, name: prod.name, qty: 1, price: prod.price, total: prod.price, tax_rate: prod.tax_rate || 0 }]);
    }
    setItemSearch("");
  };

  const verifyInventorySerial = async (serial) => {
    const sku = serialVerify?.product?.sku;
    if (!sku) return false;
    return await isSerialSoldForSku(sku, serial);
  };

  const onSerialVerified = (serial) => {
    const prod = serialVerify?.product;
    setSerialVerify(null);
    if (prod) {
      setReturnItems(prev => [...prev, { sku: prod.sku, name: prod.name, qty: 1, price: prod.price, total: prod.price, tax_rate: prod.tax_rate || 0, serialized: true, serial, serial_numbers: [serial] }]);
    }
    setItemSearch("");
  };

  const setQty = (sku, qty) => {
    const q = Math.max(1, parseInt(qty) || 1);
    setReturnItems(prev => prev.map(i => i.sku === sku ? { ...i, qty: q, total: +(q * i.price).toFixed(2) } : i));
  };

  // No-ID returns skip the customer lookup entirely — the manager PIN is the gate.
  const readyForItems = needsCustomerId ? (customerVerified && !blocked) : !!managerAuth;

  const removeItem = (key) => setReturnItems(prev => prev.filter(i => (i.serial || i.sku) !== key));

  const subtotal = returnItems.reduce((s, i) => s + i.total, 0);
  const tax = returnItems.reduce((s, i) => s + (i.total * ((i.tax_rate || 0) / 100)), 0);
  const total = +(subtotal + tax).toFixed(2);

  const processRefund = async () => {
    if (returnItems.length === 0) { toast({ title: "No items to return", variant: "destructive" }); return; }
    setProcessing(true);
    try {
      const registerId = sessionStorage.getItem("pos_register_num") || "REG-001";
      const txId = cfg.prefix + Date.now().toString(36).toUpperCase();
      const custId = needsCustomerId ? customerId.trim() : "";

      const giftCardNumber = makeGiftCardNumber();
      await base44.entities.GiftCard.create({
        card_number: giftCardNumber,
        balance: total,
        original_amount: total,
        purchase_date: new Date().toISOString(),
        purchased_by_operator_id: operator.operator_id,
        purchased_by_operator_name: operator.full_name,
        register_id: registerId,
        status: "active",
        notes: `Issued for ${cfg.title} — ${custId ? `Customer ID ${custId}` : "no customer ID captured"}`,
        transactions: [{ transaction_id: txId, amount: total, transaction_date: new Date().toISOString(), operator_id: operator.operator_id, operator_name: operator.full_name, register_id: registerId, type: "refund", remaining_balance: total }],
      });

      await base44.entities.Transaction.create({
        transaction_id: txId,
        operator_id: operator.operator_id,
        operator_name: operator.full_name,
        register_id: registerId,
        items: returnItems.map(i => ({ sku: i.sku, name: i.name, qty: i.qty, price: i.price, total: i.total, ...(i.serial_numbers ? { serial_numbers: i.serial_numbers } : {}) })),
        subtotal, tax, total,
        payment_method: "giftcard",
        giftcard_number: giftCardNumber,
        status: "refunded",
        refund_type: "total",
        amount_tendered: total,
        change_due: 0,
        customer_id: custId,
        no_receipt: true,
        manager_override_return: isManager,
        ...betaStamp(),
        ...storeStamp(),
        ...(managerAuth ? { override_operator_id: managerAuth.operator_id, override_operator_name: managerAuth.full_name } : {}),
      });

      for (const i of returnItems) {
        if (i.serial) { try { await markSerialReturned(i.sku, i.serial, { returnTransactionId: txId }); } catch {} }
      }

      const lim = store?.no_receipt_return_limit || 0;
      let newCount = 1;
      // No-ID returns can't be tracked against a customer record.
      const existing = custId ? await base44.entities.NoReceiptCustomer.filter({ customer_id: custId }) : [];
      if (!custId) {
        newCount = 0;
      } else if (existing.length > 0) {
        const r = existing[0];
        newCount = (r.return_count || 0) + 1;
        await base44.entities.NoReceiptCustomer.update(r.id, {
          return_count: newCount,
          total_refunded: +((r.total_refunded || 0) + total).toFixed(2),
          last_return_date: new Date().toISOString(),
          last_store_id: sessionStorage.getItem("pos_store_id") || "",
        });
      } else {
        await base44.entities.NoReceiptCustomer.create({
          customer_id: custId,
          return_count: 1,
          total_refunded: total,
          last_return_date: new Date().toISOString(),
          last_store_id: sessionStorage.getItem("pos_store_id") || "",
        });
      }
      let receiptWarn = "";
      if (lim > 0 && custId) {
        if (newCount >= lim) receiptWarn = `You have reached your no-receipt return limit (${newCount}/${lim}). Future no-receipt returns will be denied.`;
        else if (newCount >= Math.ceil(0.75 * lim)) receiptWarn = `You have reached 75% of your no-receipt return limit (${newCount}/${lim}). You will be cut off soon.`;
      }

      base44.entities.RegisterLog.create({
        event_type: "override",
        operator_id: operator.operator_id,
        operator_name: operator.full_name,
        operator_role: operator.role,
        register_id: registerId,
        detail: `${cfg.logLabel} — ${custId ? `Customer ID ${custId}` : "NO CUSTOMER ID"} — $${total.toFixed(2)} (refunded to gift card ${giftCardNumber})`,
        ...(managerAuth ? { override_operator_id: managerAuth.operator_id, override_operator_name: managerAuth.full_name, override_action: cfg.title } : {}),
      });

      printDoc(buildReceiptHTML({ store, txId, operatorName: operator.full_name, registerName: registerId, items: returnItems, subtotal, tax, total, paymentMethod: "giftcard", giftCardNumber, customerId: custId, mode, managerName: managerAuth?.full_name, refusal: false, limitWarn: receiptWarn }));

      toast({ title: "Return Processed", description: `${txId} — $${total.toFixed(2)} issued to gift card ${giftCardNumber}` });
      setReturnItems([]); setCustomerId(""); setCustomerVerified(false); setBlocked(false); setCustomerRec(null); setPosWarn("");
      if (isManager) setManagerAuth(null);
      onPreviewChange(null);
      loadData();
    } catch (e) {
      toast({ title: "Error", description: "Failed to process return", variant: "destructive" });
    }
    setProcessing(false);
  };

  // Starting over with a different customer, from the item step or after a refusal.
  const changeCustomer = () => { setCustomerVerified(false); setCustomerId(""); setReturnItems([]); onPreviewChange(null); setPosWarn(""); };
  const newCustomer = () => { setBlocked(false); setCustomerId(""); setBlockReason(""); };

  return {
    cfg, isManager, needsCustomerId, THEME, managerAuth, managerPin, setManagerPin, managerError, authorizing,
    customerId, setCustomerId, customerVerified, setCustomerVerified, blocked, setBlocked, blockReason, setBlockReason,
    posWarn, setPosWarn, returnItems, setReturnItems, itemSearch, setItemSearch, processing, serialVerify, setSerialVerify,
    authorizeManager, lookupCustomer, matchedProducts, addItem, verifyInventorySerial, onSerialVerified,
    setQty, readyForItems, removeItem, subtotal, tax, total, processRefund, changeCustomer, newCustomer,
  };
}