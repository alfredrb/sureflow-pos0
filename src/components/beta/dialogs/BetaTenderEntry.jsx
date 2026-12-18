import React from "react";
import { Banknote, CreditCard, Gift } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cleanAmount } from "@/lib/betaEntry";

const QUICK = [1, 5, 10, 20, 50, 100];
const quick = "h-10 rounded-md border border-border text-base text-foreground transition-colors hover:bg-muted active:bg-accent";
const tender = "flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted active:bg-accent";

// Keying a tender: the amount (blank = the full balance), then what it is paid with.
export default function BetaTenderEntry({ lane, pay, fieldRef }) {
  // Tapping a button leaves the typing position in the amount field.
  const keepFocus = (e) => { e.preventDefault(); fieldRef.current?.focus(); };
  return (
    <>
      <Input
        ref={fieldRef}
        autoFocus
        inputMode="none"
        autoComplete="off"
        value={lane.amountTendered}
        onChange={e => lane.setAmountTendered(cleanAmount(e.target.value))}
        placeholder={pay.balance.toFixed(2)}
        aria-label="Amount tendered"
        className="mt-5 h-14 font-mono text-2xl md:text-2xl"
      />
      <p className="mt-2 text-sm text-muted-foreground">Leave blank to tender the full balance.</p>
      <div onMouseDown={keepFocus}>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {QUICK.map(v => (
            <button key={v} type="button" onClick={() => lane.setAmountTendered(String(v))} className={quick}>${v}</button>
          ))}
          <button type="button" onClick={() => lane.setAmountTendered(pay.balance.toFixed(2))} className={`${quick} col-span-2`}>Exact</button>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {pay.options.map(({ m, label }) => (
            <button key={m} type="button" onClick={() => pay.commit(m)} className={tender}>
              {m === "cash" ? <Banknote className="h-5 w-5" /> : <CreditCard className="h-5 w-5" />}
              {label}
            </button>
          ))}
          {pay.giftCardAllowed && lane.tenders.length === 0 && (
            <button type="button" onClick={() => lane.setGiftCardMode(true)} className={tender}>
              <Gift className="h-5 w-5" /> Gift card
            </button>
          )}
        </div>
      </div>
    </>
  );
}