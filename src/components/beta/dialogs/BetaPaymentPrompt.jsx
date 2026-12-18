import React, { useRef, useState } from "react";
import { Award } from "lucide-react";
import POSCheckDialog from "@/components/pos/POSCheckDialog";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaKeypad from "@/components/beta/BetaKeypad";
import BetaAmountBlock from "@/components/beta/dialogs/BetaAmountBlock";
import BetaTenderList from "@/components/beta/dialogs/BetaTenderList";
import BetaTenderEntry from "@/components/beta/dialogs/BetaTenderEntry";
import BetaGiftCardEntry from "@/components/beta/dialogs/BetaGiftCardEntry";
import BetaPaymentFooter from "@/components/beta/dialogs/BetaPaymentFooter";
import usePaymentFlow from "@/hooks/usePaymentFlow";
import { cleanAmount } from "@/lib/betaEntry";
import { OFFLINE_TENDERS } from "@/hooks/useBetaRegister";

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

// Taking payment on the beta register. The tender rules are the standard register's own
// (usePaymentFlow): key an amount or leave it blank for the full balance, then pick the
// tender. Paying less than the balance leaves the rest due, which is how a sale is split.
export default function BetaPaymentPrompt({ lane }) {
  const amountRef = useRef(null);
  const cardRef = useRef(null);
  const chargeRef = useRef(null);
  const [field, setField] = useState("card");
  // Kept here and not in the pop-up, so it still holds if the pop-up is shut and reopened.
  const [saving, setSaving] = useState(false);
  const pay = usePaymentFlow({
    amountDue: lane.amountDue,
    allowedTenders: lane.isOffline ? OFFLINE_TENDERS : null,
    tenders: lane.tenders,
    onAddTender: t => lane.setTenders(prev => [...prev, t]),
    amountTendered: lane.amountTendered,
    setAmountTendered: lane.setAmountTendered,
    setGiftCardMode: lane.setGiftCardMode,
    setGiftCardNumber: lane.setGiftCardNumber,
    onSubmit: lane.completeSale,
    pinpadContext: lane.pinpadContext,
    poleContext: lane.poleContext,
    tenderRequest: lane.tenderKeyRequest,
    onTenderRequestHandled: () => lane.setTenderKeyRequest(null),
  });

  // Complete sale runs once: a second tap while the sale is being saved does nothing.
  const complete = async () => {
    if (saving) return;
    setSaving(true);
    try { await pay.submitWithPadApproval(); } finally { setSaving(false); }
  };

  const gift = lane.giftCardMode;
  // The field the keypad types into.
  const target = !gift ? { ref: amountRef, value: lane.amountTendered, set: v => lane.setAmountTendered(cleanAmount(v)) }
    : field === "charge" ? { ref: chargeRef, value: lane.giftCardAmount, set: v => lane.setGiftCardAmount(cleanAmount(v)) }
    : { ref: cardRef, value: lane.giftCardNumber, set: lane.setGiftCardNumber };
  const rewards = lane.loyaltyAppliedAmount > 0 ? `, after ${money(lane.loyaltyAppliedAmount)} in rewards` : "";

  return (
    <>
      {/* The check station prompt is the standard register's own. It opens in place of this pop-up. */}
      <POSCheckDialog open={pay.checkOpen} onOpenChange={pay.setCheckOpen}
        amount={pay.checkAmount} context={lane.laneCheckContext || {}} onAccept={pay.onCheckAccepted} />
      <BetaDialog
        open={lane.paymentOpen && !pay.checkOpen}
        onClose={() => lane.setPaymentOpen(false)}
        locked={saving}
        wide
        title={pay.settled ? "Paid in full" : `Balance due ${money(pay.balance)}`}
        description={gift ? "Scan or key in the gift card, then the amount to charge." : `Sale total ${money(lane.amountDue)}${rewards}.`}
        keypad={
          // Focus stays in the field, so keys on the lane keyboard land in it and not on
          // the sale behind the pop-up.
          <div onMouseDown={e => { e.preventDefault(); target.ref.current?.focus(); }}>
            <BetaKeypad
              decimal={!gift || field === "charge"}
              disabled={!gift && pay.settled}
              onDigit={d => target.set(target.value + d)}
              onBackspace={() => target.set(target.value.slice(0, -1))}
            />
          </div>
        }
        footer={<BetaPaymentFooter lane={lane} pay={pay} saving={saving} onComplete={complete} />}
      >
        <BetaTenderList tenders={lane.tenders} onRemove={i => lane.setTenders(prev => prev.filter((_, idx) => idx !== i))} />
        {gift
          ? <BetaGiftCardEntry lane={lane} pay={pay} cardRef={cardRef} chargeRef={chargeRef} onField={setField} />
          : pay.settled
            ? <BetaAmountBlock label="Change due" amount={pay.change} />
            : <BetaTenderEntry lane={lane} pay={pay} fieldRef={amountRef} />}
        {!gift && (
          <>
            <button
              type="button"
              onClick={() => lane.setLoyaltySignupOpen(true)}
              className="mt-3 flex h-10 items-center gap-2 text-sm text-brand hover:underline"
            >
              <Award className="h-4 w-4" /> {lane.loyaltyMember ? "Loyalty member linked" : "Sign up for loyalty"}
            </button>
            {pay.padNote && <p className="mt-2 text-sm text-warning">{pay.padNote}</p>}
          </>
        )}
      </BetaDialog>
    </>
  );
}