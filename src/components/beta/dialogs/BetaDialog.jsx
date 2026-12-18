import React from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

// The beta register's pop-up: a title, what it is asking, an optional keypad on the
// right, and the buttons centred along the foot. `locked` is for a pop-up the operator
// has to answer: it cannot be dismissed.
export default function BetaDialog({ open, onClose, locked = false, title, description, keypad, footer, children }) {
  return (
    <Dialog open={open} onOpenChange={v => !v && !locked && onClose?.()}>
      <DialogContent
        aria-describedby={description ? undefined : null}
        className={`max-h-[94vh] gap-0 overflow-y-auto p-0 font-body text-foreground sm:rounded-xl [&>button]:hidden ${keypad ? "max-w-2xl" : "max-w-md"}`}
      >
        <div className={keypad ? "grid grid-cols-1 gap-8 p-8 sm:grid-cols-2" : "p-8"}>
          <div className="min-w-0">
            <DialogTitle className={`font-heading text-2xl font-medium leading-tight ${keypad ? "" : "text-center"}`}>{title}</DialogTitle>
            {description && <DialogDescription className="mt-4 text-base">{description}</DialogDescription>}
            {children}
          </div>
          {keypad}
        </div>
        <div className="flex flex-wrap justify-center gap-4 border-t border-border p-5">{footer}</div>
      </DialogContent>
    </Dialog>
  );
}