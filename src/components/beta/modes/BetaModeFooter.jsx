import React from "react";
import { Button } from "@/components/ui/button";

// Foot of a beta screen: the way out on the left, the main action on the right.
export default function BetaModeFooter({ cancelLabel = "Cancel", onCancel, cancelDisabled, note, actionLabel, onAction, actionDisabled }) {
  return (
    <div className="flex flex-shrink-0 items-center justify-between gap-4 border-t border-border px-6 py-4">
      <Button variant="outline" disabled={cancelDisabled} onClick={onCancel} className="h-12 flex-shrink-0 rounded-full px-6 text-base">
        {cancelLabel}
      </Button>
      {note && <span className="min-w-0 truncate text-base text-muted-foreground">{note}</span>}
      <Button
        disabled={actionDisabled}
        onClick={onAction}
        className="h-14 flex-shrink-0 rounded-full bg-brand px-10 text-xl font-semibold text-brand-foreground hover:bg-brand/90"
      >
        {actionLabel}
      </Button>
    </div>
  );
}