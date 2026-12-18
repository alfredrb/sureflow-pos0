import React from "react";
import { AlertTriangle, LogOut, ShieldAlert } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import useLastValue from "@/hooks/useLastValue";

const SCREENS = { sale: "Checkout", returns: "Returns", exchange: "Exchange", cs: "Customer service", sco: "Self-checkout lanes", diagnostics: "Diagnostics" };

// Lane notices that need an answer: leaving a screen mid-transaction, a sign-out asked
// for from the admin panel, and confirming a robbery report.
export default function BetaLaneNotices({ lane }) {
  const screen = useLastValue(lane.switchGuard ? lane.posMode : null);
  const stay = () => lane.setSwitchGuard(null);
  const switchScreen = () => { lane.setPosMode(lane.switchGuard.targetMode); lane.setSidePreview(null); lane.setSwitchGuard(null); };
  const closeRobbery = () => { lane.setRobberyDialog(false); lane.setCalculatedRobberyAmount(0); };

  return (
    <>
      <BetaDialog
        open={!!lane.switchGuard}
        onClose={stay}
        mark={<BetaDialogMark icon={AlertTriangle} tone="warning" />}
        title="Transaction in progress"
        description={`There is a transaction in progress on the ${SCREENS[screen] || screen} screen. Switching does not cancel it, but unsaved progress may be lost.`}
        footer={
          <>
            <BetaDialogButton onClick={stay}>Stay here</BetaDialogButton>
            <BetaDialogButton tone="primary" onClick={switchScreen}>Switch anyway</BetaDialogButton>
          </>
        }
      />

      <BetaDialog
        open={lane.remoteLogoutDialog}
        locked
        mark={<BetaDialogMark icon={LogOut} />}
        title="Sign-out requested"
        description="An administrator has asked you to sign out of this register."
        footer={<BetaDialogButton tone="primary" onClick={lane.handleRemoteLogoutAck}>Acknowledge and sign out</BetaDialogButton>}
      >
        <BetaDetailRows rows={[{ label: "Reason", value: lane.remoteLogout.reason }]} />
      </BetaDialog>

      <BetaDialog
        open={lane.robberyDialog}
        onClose={closeRobbery}
        mark={<BetaDialogMark icon={ShieldAlert} tone="critical" />}
        title="Confirm robbery report"
        description="Amount stolen, worked out from the start of day count, the sales and the cash movements."
        footer={
          <>
            <BetaDialogButton onClick={closeRobbery}>Cancel</BetaDialogButton>
            <BetaDialogButton tone="critical" onClick={lane.confirmRobbery}>Confirm and report</BetaDialogButton>
          </>
        }
      >
        <p className="mt-5 rounded-lg border border-critical/40 p-5 text-center">
          <span className="block text-sm font-semibold text-critical">Amount stolen</span>
          <span className="mt-1 block text-4xl font-bold tabular-nums">${lane.calculatedRobberyAmount.toFixed(2)}</span>
        </p>
      </BetaDialog>
    </>
  );
}