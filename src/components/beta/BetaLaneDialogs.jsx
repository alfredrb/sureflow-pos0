import React from "react";
import SODProtocolModal from "@/components/SODProtocolModal";
import POSCashManagement from "@/components/POSCashManagement";
import ExportCashHistory from "@/components/ExportCashHistory";
import BetaOverridePrompt from "@/components/beta/dialogs/BetaOverridePrompt";
import BetaOverrideResult from "@/components/beta/dialogs/BetaOverrideResult";
import BetaModePrompts from "@/components/beta/dialogs/BetaModePrompts";
import BetaLunchPrompts from "@/components/beta/dialogs/BetaLunchPrompts";
import BetaLaneNotices from "@/components/beta/dialogs/BetaLaneNotices";

// The lane's approval prompts and notices in the beta look, and the standard register's
// own start-of-day and cash pop-ups. All of them run on the same lane rules.
export default function BetaLaneDialogs({ lane }) {
  const { operator } = lane;
  return (
    <>
      <BetaOverridePrompt lane={lane} />
      <BetaOverrideResult lane={lane} />
      <BetaModePrompts lane={lane} />
      <BetaLunchPrompts lane={lane} />
      <BetaLaneNotices lane={lane} />
      {operator && (
        <SODProtocolModal
          isOpen={lane.sodModal}
          registerId={lane.registerId}
          registerName={operator.register_name || "REG-001"}
          operatorId={operator.operator_id || ""}
          operatorName={operator.full_name || ""}
          onComplete={() => lane.setSODModal(false)}
        />
      )}
      <POSCashManagement operator={operator} isOpen={lane.cashMgmtDialog} onClose={() => lane.setCashMgmtDialog(false)} />
      <ExportCashHistory isOpen={lane.exportCashDialog} onClose={() => lane.setExportCashDialog(false)} />
    </>
  );
}