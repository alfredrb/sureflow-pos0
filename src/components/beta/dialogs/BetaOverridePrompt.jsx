import React from "react";
import { Satellite } from "lucide-react";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import useLastValue from "@/hooks/useLastValue";

// A CSM or Manager approving a protected action at the lane, or the request going to
// the admin panel instead. The check, the two-person rule and the log are the lane's own.
export default function BetaOverridePrompt({ lane }) {
  const fkey = useLastValue(lane.pendingFunctionKey);
  const who = fkey?.requires_role === "manager" ? "Manager" : "CSM or Manager";
  const isSupervisor = ["csm", "manager"].includes(lane.operator?.role);
  const close = () => {
    lane.setSupOverrideDialog(false);
    lane.setSupOverridePin("");
    lane.setSupOverrideUserId("");
    lane.setSupOverrideError("");
    lane.setPendingFunctionKey(null);
  };

  return (
    <BetaCredentialPrompt
      open={lane.supOverrideDialog}
      onClose={close}
      title={`${who} approval needed`}
      description={`"${fkey?.label || "This action"}" needs a ${who} to approve it. Enter their ID and PIN, or send a remote request.`}
      note={isSupervisor ? "You cannot approve your own action. A different CSM or Manager must approve it, or send a remote request." : ""}
      idLabel="Supervisor ID"
      operatorId={lane.supOverrideUserId}
      setOperatorId={lane.setSupOverrideUserId}
      pin={lane.supOverridePin}
      setPin={lane.setSupOverridePin}
      error={lane.supOverrideError}
      onSubmit={lane.handleSupOverrideSubmit}
      extra={
        <BetaDialogButton onClick={lane.sendRemoteOverrideRequest}>
          <Satellite /> Remote request
        </BetaDialogButton>
      }
    />
  );
}