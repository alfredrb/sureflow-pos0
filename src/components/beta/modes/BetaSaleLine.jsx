import React from "react";
import { Check, Minus, Plus, Ban } from "lucide-react";

const round = "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-input text-foreground hover:bg-muted";

// One line of a looked-up sale on the beta Returns and Exchange screens. Tapping the
// line picks it, and the stepper sets how many are coming back.
export default function BetaSaleLine({ name, each, note, noteTone = "text-muted-foreground", checked, blocked, flagged, qty, canStep = true, onToggle, onMinus, onPlus, amount }) {
  const mark = blocked ? "border-border text-muted-foreground"
    : flagged ? "border-critical text-critical"
    : checked ? "border-brand bg-brand text-brand-foreground"
    : "border-input";
  return (
    // Focusable by tap only, so tapping a line puts the on-screen keyboard away. Not in
    // the tab order and no key handling: a scanned receipt ends in Enter.
    <div
      tabIndex={-1}
      onClick={() => !blocked && onToggle()}
      className={`flex items-center gap-4 border-b border-border py-3 ${blocked ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 ${mark}`}>
        {blocked ? <Ban className="h-4 w-4" /> : checked ? <Check className="h-4 w-4" /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg text-foreground">{name}</p>
        <p className="text-sm text-muted-foreground">
          ${each} each{note && <span className={`ml-2 font-medium ${noteTone}`}>{note}</span>}
        </p>
      </div>
      {checked && (
        <div className="flex w-32 flex-shrink-0 items-center justify-between" onClick={e => e.stopPropagation()}>
          {canStep ? <button type="button" onClick={onMinus} aria-label="One fewer" className={round}><Minus className="h-4 w-4" /></button> : <span className="w-10" />}
          <span className="text-lg text-foreground">{qty}</span>
          {canStep ? <button type="button" onClick={onPlus} aria-label="One more" className={round}><Plus className="h-4 w-4" /></button> : <span className="w-10" />}
        </div>
      )}
      {amount != null && <p className="w-24 flex-shrink-0 text-right text-lg font-medium tabular-nums text-foreground">${amount}</p>}
    </div>
  );
}