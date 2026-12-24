import { useRef, useState } from "react";
import { buildReceipt, commitSaleTransaction, lookupGiftCardTender, commitGiftCardSale } from "@/lib/posSaleCommit";
import { appliedTotal, balanceDue, changeFrom, isSettled, primaryTender, tendersAllowed } from "@/lib/tenderSplit";
import { submitOfflineSale } from "@/lib/offlineSale";
import { toLogLine } from "@/lib/saleLines";
import { collectSaleRating } from "@/lib/pinpadFlow";
import { showChangeOnPole } from "@/lib/poleDisplayFlow";
import { showSaleCompleteOnPole } from "@/lib/poleStates";
import useSaleTiming from "@/hooks/useSaleTiming";

// What the customer actually saved on this sale: every marked-down line plus any
// rewards credit applied. Shown on the pole after the change screen.
function saleSavings(cart, loyaltyAppliedAmount) {
  const markdowns = cart.reduce(
    (s, i) => s + Math.max(0, (i.original_price ?? i.price) - i.price) * (i.qty || 1), 0
  );
  return +(markdowns + (loyaltyAppliedAmount || 0)).toFixed(2);
}

// Sale completion for the POS register page: split-tender settlement, gift-card
// tender validation, and the training / offline / live commit paths with receipts.
// Owns the tender + gift-card entry state so the page stays orchestration-only.
export default function usePosSaleCompletion({
  cart, setCart, products, operator, subtotal, tax, total, amountDue,
  storeConfig, trainingMode, isOffline, offlineTenders, refreshConnectivity,
  taxExemptAppliedId, setTaxExemptAppliedId, taxExemptProfile,
  loyaltyMember, setLoyaltyMember, loyaltyAppliedAmount, setLoyaltyAppliedAmount,
  rewardsConfirmedOnPinpad = false, setRewardsConfirmedOnPinpad,
  paymentOpen, setPaymentOpen, setReceiptData, setLastReceipt,
  poleContext, pinpadContext, writeLog, toast, loadData,
  // The associate discount on this sale, when one is on. It is saved with the sale.
  associateDiscount = null,
}) {
  // How long this sale takes, saved with it for the productivity reports.
  const timing = useSaleTiming({ cart, paymentOpen });
  const [amountTendered, setAmountTendered] = useState("");
  // Tenders applied to the sale in progress. One entry = a normal sale, more = split.
  const [tenders, setTenders] = useState([]);
  const [giftCardMode, setGiftCardMode] = useState(false);
  const [giftCardNumber, setGiftCardNumber] = useState("");
  const [giftCardAmount, setGiftCardAmount] = useState("");
  const [giftCardValidating, setGiftCardValidating] = useState(false);
  const [giftCardError, setGiftCardError] = useState("");
  const [giftCardResult, setGiftCardResult] = useState(null); // { approved: bool, card: {...}, message: string }

  // One save per sale. `saving` is set while a sale is being saved. `savedCart` is the cart
  // of the sale completed last, so a press that lands after the save but before the screen
  // has cleared is refused as well.
  const saving = useRef(false);
  const savedCart = useRef(null);
  const once = (save) => async () => {
    if (saving.current || savedCart.current === cart) return;
    saving.current = true;
    try { await save(); } finally { saving.current = false; }
  };

  const clearSaleState = () => {
    savedCart.current = cart;
    timing.release();
    setCart([]); setPaymentOpen(false); setAmountTendered("");
    setTenders([]); setGiftCardMode(false);
    setTaxExemptAppliedId(""); setLoyaltyMember(null); setLoyaltyAppliedAmount(0);
    setRewardsConfirmedOnPinpad?.(false);
  };

  const completeSale = async () => {
    if (cart.length === 0) return;
    const missingSerials = cart.find(i => i.serialized && !(i.serial_numbers && i.serial_numbers.length === i.qty));
    if (missingSerials) {
      toast({ title: "Missing Serial Number", description: `${missingSerials.name} requires a serial number for each unit.`, variant: "destructive" });
      return;
    }
    if (!isSettled(amountDue, tenders)) {
      toast({ title: "Balance Still Due", description: `$${balanceDue(amountDue, tenders).toFixed(2)} remains — apply another tender.`, variant: "destructive" });
      return;
    }
    const txId = "TX-" + Date.now().toString(36).toUpperCase();
    const registerId = sessionStorage.getItem("pos_register_num") || "REG-001";
    // Read once, here: a sale that falls back to the offline outbox keeps the time it
    // was completed, not the time the cloud gave up.
    const timed = timing.read();
    // The primary tender is what every existing report reads; the tenders array
    // carries the full split breakdown alongside it.
    const method = primaryTender(tenders);
    const tendered = appliedTotal(tenders);
    const changeDue = changeFrom(amountDue, tenders);
    const loyaltyPct = storeConfig?.loyalty_points_percentage ?? 5;
    const rewardsEarned = loyaltyMember ? +(subtotal * (loyaltyPct / 100)).toFixed(2) : 0;
    const receiptBase = {
      txId, operator, registerId, cart, subtotal, tax, total,
      paymentMethod: method, amountTendered: tendered, changeDue, tenders,
      loyaltyAppliedAmount, rewardsEarned, taxExempt: taxExemptProfile,
    };

    // Training mode: simulate the sale without recording anything — no transaction log
    // entry, no stock changes, no register log. Only show a receipt for practice.
    if (trainingMode) {
      const practiceBalance = loyaltyMember ? +(loyaltyMember.rewards_balance - loyaltyAppliedAmount + rewardsEarned).toFixed(2) : null;
      const practice = buildReceipt({ ...receiptBase, loyaltyMember, newBalance: practiceBalance });
      toast({ title: "Training Sale Complete", description: `${txId} — Change: $${changeDue.toFixed(2)} (not recorded)` });
      showChangeOnPole(poleContext, { total, change: changeDue });
      setReceiptData(practice);
      setLastReceipt(practice);
      clearSaleState();
      return;
    }

    // Queue the sale on the relay outbox. Returns false (cart kept) when the tender is
    // not offline-eligible or the relay will not take it.
    const queueOffline = async () => {
      if (!tendersAllowed(tenders, offlineTenders)) {
        toast({ title: "Tender Not Available", description: "Only cash and check are permitted while offline.", variant: "destructive" });
        return false;
      }
      try {
        await submitOfflineSale({ txId, operator, registerId, cart, subtotal, tax, total, paymentMethod: method, amountTendered: tendered, changeDue, tenders, taxExemptId: taxExemptAppliedId, timing: timed, associate: associateDiscount });
      } catch (e) {
        toast({ title: "Sale Not Saved", description: "The cloud and the local relay are both unavailable. Get a manager.", variant: "destructive" });
        return false;
      }
      const offlineReceipt = buildReceipt({ ...receiptBase, loyaltyAppliedAmount: 0, rewardsEarned: 0, loyaltyMember: null });
      toast({ title: "Sale Saved Offline", description: `${txId} — will upload when the connection returns.` });
      showChangeOnPole(poleContext, { total, change: changeDue });
      setReceiptData(offlineReceipt);
      setLastReceipt(offlineReceipt);
      clearSaleState();
      refreshConnectivity();
      return true;
    };

    // Relay already reports the cloud down — go straight to the outbox.
    if (isOffline) { await queueOffline(); return; }

    try {
      const newBalance = await commitSaleTransaction({
        txId, operator, registerId,
        storeId: sessionStorage.getItem("pos_store_id") || "",
        cart, products, subtotal, tax, total,
        paymentMethod: method, amountTendered: tendered, changeDue, tenders,
        trainingMode, taxExemptId: taxExemptAppliedId,
        loyaltyMember, loyaltyAppliedAmount, rewardsEarned, rewardsConfirmedOnPinpad,
        timing: timed, associate: associateDiscount,
      });
      toast({ title: "Sale Complete", description: `Transaction ${txId} — Change: $${changeDue.toFixed(2)}` });
      writeLog("transaction", `Sale completed — ${cart.length} item(s)`, {
        transaction_id: txId,
        transaction_total: total,
        items: cart.map(toLogLine),
      });
      const receipt = buildReceipt({ ...receiptBase, loyaltyMember, newBalance });
      setReceiptData(receipt);
      setLastReceipt(receipt);
      clearSaleState();
      showSaleCompleteOnPole(poleContext, {
        total, change: changeDue,
        savings: saleSavings(cart, loyaltyAppliedAmount), points: rewardsEarned,
      });
      // Rating screen runs on the customer pad while the operator hands over the
      // receipt — it stores itself against the sale and never blocks the lane.
      collectSaleRating(pinpadContext, txId);
      loadData();
    } catch (e) {
      // The cloud write failed even though the relay status still read online (the
      // 15s poll lags a real outage). Fall back to the relay outbox — it uploads
      // idempotently on transaction_id, so a partial cloud write cannot duplicate.
      console.error("Cloud sale commit failed, queueing offline:", e);
      await queueOffline();
    }
  };

  // Validate a gift-card tender before completing the sale.
  const validateGiftCardTender = async () => {
    if (!giftCardNumber.trim() || !giftCardAmount.trim()) {
      setGiftCardError("Please enter gift card number and amount");
      return;
    }
    setGiftCardValidating(true);
    setGiftCardError("");
    try {
      const { error, result } = await lookupGiftCardTender(giftCardNumber, giftCardAmount);
      if (error) setGiftCardError(error);
      else setGiftCardResult(result);
    } catch (e) {
      setGiftCardError("Error validating gift card");
    }
    setGiftCardValidating(false);
  };

  const closeGiftCardResult = () => {
    setGiftCardResult(null); setGiftCardNumber(""); setGiftCardAmount(""); setGiftCardError("");
    setGiftCardMode(false);
    if (giftCardResult?.approved) setPaymentOpen(false);
  };

  // Complete the sale using an approved gift-card tender.
  const completeGiftCardSale = async () => {
    const txId = "TX-" + Date.now().toString(36).toUpperCase();
    const chargeAmount = giftCardResult.chargeAmount;
    const registerId = sessionStorage.getItem("pos_register_num") || "REG-001";
    const loyaltyPct = storeConfig?.loyalty_points_percentage ?? 5;
    const rewardsEarned = loyaltyMember ? +(subtotal * (loyaltyPct / 100)).toFixed(2) : 0;
    const receiptBase = {
      txId, operator, registerId, cart, subtotal, tax, total,
      paymentMethod: "giftcard", amountTendered: chargeAmount, changeDue: 0,
      tenders: [{ method: "giftcard", amount: chargeAmount, reference: giftCardResult.card.card_number }],
      loyaltyAppliedAmount, rewardsEarned, taxExempt: taxExemptProfile,
    };
    const clearSale = () => {
      clearSaleState();
      setGiftCardResult(null); setGiftCardNumber(""); setGiftCardAmount("");
    };

    // Training mode: no balance deduction, no transaction, no stock change.
    if (trainingMode) {
      const practiceBalance = loyaltyMember ? +(loyaltyMember.rewards_balance - loyaltyAppliedAmount + rewardsEarned).toFixed(2) : null;
      const practice = buildReceipt({ ...receiptBase, loyaltyMember, newBalance: practiceBalance });
      toast({ title: "Training Sale Complete", description: `${txId} — Paid with gift card (not recorded)` });
      setReceiptData(practice);
      setLastReceipt(practice);
      clearSale();
      return;
    }

    try {
      const newBalance = await commitGiftCardSale({
        card: giftCardResult.card, chargeAmount,
        txId, operator, registerId,
        storeId: sessionStorage.getItem("pos_store_id") || "",
        cart, products, subtotal, tax, total,
        trainingMode, taxExemptId: taxExemptAppliedId,
        loyaltyMember, loyaltyAppliedAmount, rewardsEarned, rewardsConfirmedOnPinpad,
        timing: timing.read(), associate: associateDiscount,
      });
      toast({ title: "Sale Complete", description: `Transaction ${txId} — Paid with gift card` });
      writeLog("transaction", `Sale completed — ${cart.length} item(s)`, { transaction_id: txId, transaction_total: total, items: cart.map(toLogLine) });
      const receipt = buildReceipt({ ...receiptBase, loyaltyMember, newBalance });
      setReceiptData(receipt);
      setLastReceipt(receipt);
      clearSale();
      showSaleCompleteOnPole(poleContext, {
        total, change: 0,
        savings: saleSavings(cart, loyaltyAppliedAmount), points: rewardsEarned,
      });
      collectSaleRating(pinpadContext, txId);
      loadData();
    } catch (e) {
      toast({ title: "Unable to Process Sale", description: e?.message || "Failed to process gift card sale", variant: "destructive" });
    }
  };

  return {
    tenders, setTenders, amountTendered, setAmountTendered,
    giftCardMode, setGiftCardMode, giftCardNumber, setGiftCardNumber,
    giftCardAmount, setGiftCardAmount, giftCardError, giftCardValidating, giftCardResult,
    completeSale: once(completeSale), validateGiftCardTender, closeGiftCardResult,
    completeGiftCardSale: once(completeGiftCardSale),
  };
}