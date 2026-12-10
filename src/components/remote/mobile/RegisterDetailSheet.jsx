import React from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import RegisterStatusCard from "@/components/remote/RegisterStatusCard";
import SCOLaneCard from "@/components/remote/SCOLaneCard";

// Bottom sheet for one lane. A cashiered register shows the full register card with
// its Pause and Logout controls; a self-checkout lane shows its live cart.
export default function RegisterDetailSheet({ open, reg, onClose, info, scoState, scoRequest, csmApproval, onTogglePause, onLogout, onViewTx }) {
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent side="bottom" className="max-h-[88vh] overflow-y-auto rounded-t-3xl border-t-0 px-4 pb-8 pt-3">
        <SheetTitle className="sr-only">{reg?.name || "Register"}</SheetTitle>
        <SheetDescription className="sr-only">Register status and controls</SheetDescription>
        <span className="mx-auto mb-6 block h-1 w-12 rounded-full bg-muted-foreground/40" />
        {reg && (reg.feature_self_checkout ? (
          <SCOLaneCard lane={reg} state={scoState} request={scoRequest} />
        ) : (
          <RegisterStatusCard flat reg={reg} {...info} csmApproval={csmApproval}
            onTogglePause={onTogglePause} onLogout={onLogout} onViewTx={onViewTx} />
        ))}
      </SheetContent>
    </Sheet>
  );
}