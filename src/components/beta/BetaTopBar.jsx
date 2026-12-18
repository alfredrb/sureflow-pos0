import React from "react";
import { Menu, X } from "lucide-react";

// Dark header of the beta register: the menu button, the way back out of a screen,
// the clock and the lane's quick controls.
export default function BetaTopBar({ title = "Checkout", onMenu, onExit, exitLabel = "Exit", currentTime, registerId, operator, children }) {
  return (
    <header className="flex h-14 flex-shrink-0 items-center justify-between gap-3 bg-foreground px-4 text-background">
      <div className="flex min-w-0 items-center gap-2">
        {onMenu && (
          <button type="button" onClick={onMenu} aria-label="Menu" className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full hover:bg-background/10">
            <Menu className="h-5 w-5" />
          </button>
        )}
        {onExit && (
          <button type="button" onClick={onExit} className="flex h-10 flex-shrink-0 items-center gap-2 rounded-full px-3 text-lg hover:bg-background/10">
            <X className="h-5 w-5" /> {exitLabel}
          </button>
        )}
        <span className="truncate pl-1 text-lg">{title}</span>
        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brand-foreground">Beta</span>
      </div>
      <div className="flex flex-shrink-0 items-center gap-2">
        <span className="hidden text-right text-xs leading-tight text-background/60 lg:block">
          <span className="block font-mono">{registerId}</span>
          <span className="block">Operator {operator?.operator_id}</span>
        </span>
        <span className="hidden px-2 text-sm md:inline">
          {currentTime.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
        </span>
        {children}
      </div>
    </header>
  );
}