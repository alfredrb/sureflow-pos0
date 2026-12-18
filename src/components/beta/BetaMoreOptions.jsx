import React from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { keyLabel, keyDisabled, keyRole, moreOptionKeys } from "@/lib/betaActions";

const ROLE = { csm: "CSM", manager: "MGR" };

const Option = ({ label, tag, disabled, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="flex h-14 w-full items-center justify-center gap-2 rounded-md border border-foreground/60 px-4 text-base font-medium text-foreground hover:bg-muted active:bg-accent disabled:pointer-events-none disabled:border-border disabled:text-muted-foreground"
  >
    {label}
    {tag && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{tag}</span>}
  </button>
);

// Side panel of everything that is not on the checkout itself: the other register
// modes this lane has turned on, then the store's own function keys.
export default function BetaMoreOptions({ open, onClose, lane }) {
  const f = lane.registerFeatures;
  const run = (fn) => () => { onClose(); fn(); };
  const state = { cartEmpty: lane.cart.length === 0, hasReceipt: !!lane.lastReceipt };
  const modes = [
    f.feature_returns && { id: "returns", label: "Returns" },
    f.feature_exchange && { id: "exchange", label: "Exchange" },
    f.feature_customer_service && { id: "cs", label: "Customer service" },
    f.feature_attendant && { id: "sco", label: "Self-checkout lanes", tag: lane.scoPending > 0 ? `${lane.scoPending} waiting` : "" },
    (lane.operator?.role === "technician" || lane.diagnosticsMode) && { id: "diagnostics", label: "Diagnostics" },
  ].filter(Boolean);

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent side="right" aria-describedby={undefined} className="flex w-96 flex-col gap-0 p-0 sm:max-w-md">
        <SheetTitle className="border-b border-border px-6 py-5 text-xl font-medium">Additional options</SheetTitle>
        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {modes.map(m => <Option key={m.id} label={m.label} tag={m.tag} onClick={run(() => lane.selectMode(m.id))} />)}
          {moreOptionKeys(lane.functionKeys).map(fk => (
            <Option
              key={fk.id || fk.key_number}
              label={keyLabel(fk)}
              tag={ROLE[keyRole(fk)]}
              disabled={keyDisabled(fk, state)}
              onClick={run(() => lane.handleFunctionKey(fk))}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}