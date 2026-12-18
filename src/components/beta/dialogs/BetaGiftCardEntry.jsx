import React from "react";
import { Input } from "@/components/ui/input";
import { hasCustomerSurface } from "@/lib/pinpadFlow";
import { cleanAmount } from "@/lib/betaEntry";

const field = "h-14 font-mono text-2xl placeholder:font-body placeholder:text-base md:text-2xl";

// Paying with a gift card: the card number (scanned, keyed here, or keyed by the
// customer on their own screen) and the amount to charge to it.
export default function BetaGiftCardEntry({ lane, pay, cardRef, chargeRef, onField }) {
  return (
    <>
      <Input
        ref={cardRef}
        autoFocus
        autoComplete="off"
        value={lane.giftCardNumber}
        onChange={e => lane.setGiftCardNumber(e.target.value)}
        onFocus={() => onField("card")}
        placeholder="Gift card number"
        aria-label="Gift card number"
        className={`mt-5 ${field}`}
      />
      {hasCustomerSurface(pay.pad) && (
        <button
          type="button"
          onClick={pay.readGiftCardFromPad}
          disabled={!!pay.padBusy}
          className="mt-3 h-11 w-full rounded-md border border-border text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {pay.padBusy === "giftcard" ? `Waiting on the ${pay.surface}...` : `Have the customer key it on the ${pay.surface}`}
        </button>
      )}
      {pay.padNote && <p className="mt-2 text-sm text-warning">{pay.padNote}</p>}
      <Input
        ref={chargeRef}
        inputMode="none"
        autoComplete="off"
        value={lane.giftCardAmount}
        onChange={e => lane.setGiftCardAmount(cleanAmount(e.target.value))}
        onFocus={() => onField("charge")}
        placeholder="Amount to charge"
        aria-label="Amount to charge"
        className={`mt-4 ${field}`}
      />
      {lane.giftCardError && <p className="mt-3 text-sm text-destructive">{lane.giftCardError}</p>}
    </>
  );
}