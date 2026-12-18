import React from "react";
import { Utensils } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";

// The scheduled lunch reminder, and the lockout once the lunch time has passed: the
// register stays locked until the operator signs out or a CSM or Manager approves.
export default function BetaLunchPrompts({ lane }) {
  const shift = lane.todayShift;
  const closeInfo = () => lane.setLunchDialogOpen(false);

  return (
    <>
      <BetaDialog
        open={lane.lunchDialogOpen}
        onClose={closeInfo}
        mark={<BetaDialogMark icon={Utensils} tone="warning" />}
        title="Scheduled lunch"
        description="Your lunch break is scheduled to begin soon."
        footer={<BetaDialogButton tone="primary" onClick={closeInfo}>Got it</BetaDialogButton>}
      >
        <BetaDetailRows rows={[{ label: "Lunch starts", value: shift?.lunch_start }, { label: "Lunch ends", value: shift?.lunch_end }]} />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          After {shift?.lunch_start} the register locks until you take your lunch or a supervisor approves more work.
        </p>
      </BetaDialog>

      <BetaCredentialPrompt
        open={!!(lane.lunchState?.past && !lane.lunchOverrideApplied)}
        locked
        title="Lunch break overdue"
        description={`Your scheduled lunch began at ${shift?.lunch_start}. Take your lunch now, or have a CSM or Manager approve more work with their Operator ID and PIN.`}
        operatorId={lane.lunchOverrideId}
        setOperatorId={lane.setLunchOverrideId}
        pin={lane.lunchOverridePin}
        setPin={lane.setLunchOverridePin}
        error={lane.lunchOverrideError}
        submitLabel="Approve"
        onSubmit={lane.handleLunchOverride}
        extra={<BetaDialogButton onClick={lane.logout}>Sign out</BetaDialogButton>}
      />
    </>
  );
}