import React from "react";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";

// The beta register while an administrator has it paused: nothing can be rung up
// until a CSM or Manager unlocks it.
export default function BetaPausedScreen({ lane }) {
  return (
    <div className="h-screen w-screen bg-background">
      <BetaCredentialPrompt
        open
        locked
        title="Register paused"
        description="An administrator has locked this register. A CSM or Manager must enter their Operator ID and PIN to unlock it."
        idLabel="Supervisor ID"
        operatorId={lane.pauseUnlockId}
        setOperatorId={lane.setPauseUnlockId}
        pin={lane.pauseUnlockPin}
        setPin={lane.setPauseUnlockPin}
        error={lane.pauseUnlockError}
        submitLabel="Unlock"
        onSubmit={lane.handlePauseUnlock}
      />
    </div>
  );
}