import { useEffect, useRef, useState } from "react";
import { TENDER_OPTIONS, balanceDue, changeFrom, isSettled, resolveTenderAmount } from "@/lib/tenderSplit";
import { hasCustomerSurface, customerSurfaceLabel, enterNumberOnPinpad, confirmAmountOnPinpad, promptOnPinpad } from "@/lib/pinpadFlow";
import { showTenderPromptOnPole } from "@/lib/poleStates";

// The tender rules behind the payment pop-up, shared by the standard and the beta
// register so both commit a tender, route a check and ask the customer the same way.
export default function usePaymentFlow({
  amountDue, allowedTenders, tenders, onAddTender, amountTendered, setAmountTendered,
  setGiftCardMode, setGiftCardNumber, onSubmit, pinpadContext, poleContext,
  tenderRequest, onTenderRequestHandled,
}) {
  const pad = pinpadContext || {};
  // Which surface the customer is asked on — this lane's touch monitor, or a pinpad.
  const surface = customerSurfaceLabel(pad);
  // Customer-facing surface: keys the gift card number and confirms the amount due.
  const [padBusy, setPadBusy] = useState("");   // "" | "giftcard" | "confirm"
  const [padNote, setPadNote] = useState("");
  // Check tender routes through the cheque station first (MICR read + franking)
  // and only becomes a committed tender once the cheque is accepted.
  const [checkOpen, setCheckOpen] = useState(false);
  const [checkAmount, setCheckAmount] = useState(0);
  const options = allowedTenders ? TENDER_OPTIONS.filter(t => allowedTenders.includes(t.m)) : TENDER_OPTIONS;
  const balance = balanceDue(amountDue, tenders);
  const change = changeFrom(amountDue, tenders);
  const settled = isSettled(amountDue, tenders);
  const giftCardAllowed = !allowedTenders || allowedTenders.includes("giftcard");

  const commit = (method) => {
    const amt = resolveTenderAmount(method, amountTendered, amountDue, tenders);
    if (amt <= 0) return;
    // Card / check tenders tell the customer what to do on the pole, alongside
    // whatever the pinpad shows.
    showTenderPromptOnPole(poleContext || {}, method);
    if (method === "check") {
      setCheckAmount(amt);
      setCheckOpen(true);
      return;
    }
    onAddTender({ method, amount: amt });
    setAmountTendered("");
  };

  // A physical tender key (CASH / CHECK / CREDIT…) commits through the same path
  // as its on-screen twin, using whatever amount the operator keyed.
  useEffect(() => {
    if (!tenderRequest) return;
    if (tenderRequest.method === "giftcard") setGiftCardMode(true);
    else commit(tenderRequest.method);
    onTenderRequestHandled?.();
  }, [tenderRequest?.seq]);

  // Gift card number keyed by the customer on the pad instead of read aloud.
  const readGiftCardFromPad = async () => {
    setPadBusy("giftcard"); setPadNote("");
    const value = await enterNumberOnPinpad(pad, { title: "ENTER GIFT CARD NUMBER", maxLength: 24 });
    setPadBusy("");
    if (value) setGiftCardNumber(value);
    else setPadNote(`The ${surface} did not return a number — key it here instead.`);
  };

  // The customer approves the amount on the pad before the sale commits. An
  // unreachable pad reads as approved so the lane is never stuck.
  // A sale paid only in cash, check and/or store credit skips the approval: the tender is
  // already in the cashier's hand, so there is nothing left for the customer to confirm.
  const noApprovalNeeded = tenders.length > 0 && tenders.every(t => ["cash", "check", "store_credit"].includes(t.method));
  const approveThenSubmit = async () => {
    // The sale's own promise is handed back, so a caller can wait for it to be saved.
    if (noApprovalNeeded || !hasCustomerSurface(pad)) return onSubmit();
    setPadBusy("confirm"); setPadNote("");
    const { approved } = await confirmAmountOnPinpad(pad, amountDue);
    setPadBusy("");
    if (!approved) {
      promptOnPinpad(pad, "CANCELLED", ["Please see the cashier."]);
      setPadNote(`Customer declined the amount on the ${surface}.`);
      return;
    }
    return onSubmit();
  };
  // One press at a time: a second press while the customer is approving or the sale is
  // being saved does nothing.
  const submitting = useRef(false);
  const submitWithPadApproval = async () => {
    if (submitting.current) return;
    submitting.current = true;
    try { return await approveThenSubmit(); } finally { submitting.current = false; }
  };

  const onCheckAccepted = (t) => {
    setCheckOpen(false);
    setAmountTendered("");
    onAddTender({ method: "check", amount: t.amount, reference: t.reference, account_last4: t.account_last4 });
  };

  return {
    pad, surface, padBusy, padNote, checkOpen, setCheckOpen, checkAmount,
    options, balance, change, settled, giftCardAllowed,
    commit, readGiftCardFromPad, submitWithPadApproval, onCheckAccepted,
  };
}