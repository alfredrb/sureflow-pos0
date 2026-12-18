import React from "react";
import { Check, Clock, X } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import useLastValue from "@/hooks/useLastValue";

// What came back from a remote override request: approved, declined or timed out.
export default function BetaOverrideResult({ lane }) {
  const result = useLastValue(lane.remoteResultDialog);
  const close = () => lane.setRemoteResultDialog(null);
  const outcome = result?.approved
    ? { title: "Remote override approved", icon: Check, tone: "success" }
    : result?.expired
      ? { title: "Override request expired", icon: Clock, tone: "warning" }
      : { title: "Remote override declined", icon: X, tone: "critical" };

  return (
    <BetaDialog
      open={!!lane.remoteResultDialog}
      onClose={close}
      mark={<BetaDialogMark icon={outcome.icon} tone={outcome.tone} />}
      title={outcome.title}
      footer={<BetaDialogButton tone="primary" onClick={close}>OK</BetaDialogButton>}
    >
      <BetaDetailRows
        rows={[
          { label: "Action", value: result?.action },
          { label: result?.approved ? "Approved by" : "Declined by", value: result?.by },
          { label: "Note", value: result?.note },
        ]}
      />
    </BetaDialog>
  );
}