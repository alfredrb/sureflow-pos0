import React from "react";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";

// A CSM or Manager turning on training mode or diagnostics.
export default function BetaModePrompts({ lane }) {
  const closeTraining = () => {
    lane.setTrainingModeDialog(false);
    lane.setTrainingModeId(""); lane.setTrainingModePin(""); lane.setTrainingModeError("");
  };
  const closeDiag = () => {
    lane.setDiagOverrideDialog(false);
    lane.setDiagOverrideId(""); lane.setDiagOverridePin(""); lane.setDiagOverrideError("");
  };

  return (
    <>
      <BetaCredentialPrompt
        open={lane.trainingModeDialog}
        onClose={closeTraining}
        title="Turn on training mode"
        description="Sales rung up in training mode are not recorded. A CSM or Manager must approve with their Operator ID and PIN."
        operatorId={lane.trainingModeId}
        setOperatorId={lane.setTrainingModeId}
        pin={lane.trainingModePin}
        setPin={lane.setTrainingModePin}
        error={lane.trainingModeError}
        submitLabel="Turn on"
        onSubmit={lane.enableTrainingMode}
      />
      <BetaCredentialPrompt
        open={lane.diagOverrideDialog}
        onClose={closeDiag}
        title="Turn on diagnostics"
        description="A CSM or Manager must approve with their Operator ID and PIN. The register stays in training mode until you sign out or leave diagnostics."
        operatorId={lane.diagOverrideId}
        setOperatorId={lane.setDiagOverrideId}
        pin={lane.diagOverridePin}
        setPin={lane.setDiagOverridePin}
        error={lane.diagOverrideError}
        submitLabel="Turn on"
        onSubmit={lane.authorizeDiagnostics}
      />
    </>
  );
}