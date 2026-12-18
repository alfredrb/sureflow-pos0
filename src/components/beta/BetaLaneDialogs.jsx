import React from "react";
import POSSupervisorOverrideDialog from "@/components/pos/POSSupervisorOverrideDialog";
import POSRemoteOverrideStatus from "@/components/pos/POSRemoteOverrideStatus";
import POSSwitchGuardDialog from "@/components/pos/POSSwitchGuardDialog";
import POSModeAuthDialogs from "@/components/pos/POSModeAuthDialogs";
import POSSecurityDialogs from "@/components/pos/POSSecurityDialogs";
import POSLunchDialogs from "@/components/pos/POSLunchDialogs";
import SODProtocolModal from "@/components/SODProtocolModal";
import POSCashManagement from "@/components/POSCashManagement";
import ExportCashHistory from "@/components/ExportCashHistory";

// The standard register's own authorization, start-of-day, cash, security and lunch
// prompts, driven by the beta lane.
export default function BetaLaneDialogs({ lane }) {
  const { operator } = lane;
  return (
    <>
      <POSSupervisorOverrideDialog
        open={lane.supOverrideDialog}
        onOpenChange={v => {
          lane.setSupOverrideDialog(v);
          if (!v) { lane.setSupOverridePin(""); lane.setSupOverrideUserId(""); lane.setSupOverrideError(""); lane.setPendingFunctionKey(null); }
        }}
        fkey={lane.pendingFunctionKey}
        userId={lane.supOverrideUserId}
        setUserId={lane.setSupOverrideUserId}
        pin={lane.supOverridePin}
        setPin={lane.setSupOverridePin}
        error={lane.supOverrideError}
        onSubmit={lane.handleSupOverrideSubmit}
        onSendRemote={lane.sendRemoteOverrideRequest}
        operator={operator}
      />
      <POSRemoteOverrideStatus result={lane.remoteResultDialog} onCloseResult={() => lane.setRemoteResultDialog(null)} />
      <POSSwitchGuardDialog
        open={!!lane.switchGuard}
        currentMode={lane.posMode}
        onStay={() => lane.setSwitchGuard(null)}
        onSwitch={() => { lane.setPosMode(lane.switchGuard.targetMode); lane.setSidePreview(null); lane.setSwitchGuard(null); }}
      />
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
      <POSModeAuthDialogs
        trainingOpen={lane.trainingModeDialog}
        setTrainingOpen={v => { lane.setTrainingModeDialog(v); if (!v) { lane.setTrainingModeId(""); lane.setTrainingModePin(""); lane.setTrainingModeError(""); } }}
        trainingId={lane.trainingModeId}
        setTrainingId={lane.setTrainingModeId}
        trainingPin={lane.trainingModePin}
        setTrainingPin={lane.setTrainingModePin}
        trainingError={lane.trainingModeError}
        onEnableTraining={lane.enableTrainingMode}
        diagOpen={lane.diagOverrideDialog}
        setDiagOpen={v => { lane.setDiagOverrideDialog(v); if (!v) { lane.setDiagOverrideId(""); lane.setDiagOverridePin(""); lane.setDiagOverrideError(""); } }}
        diagId={lane.diagOverrideId}
        setDiagId={lane.setDiagOverrideId}
        diagPin={lane.diagOverridePin}
        setDiagPin={lane.setDiagOverridePin}
        diagError={lane.diagOverrideError}
        onEnableDiagnostics={lane.authorizeDiagnostics}
      />
      <POSSecurityDialogs
        remoteLogoutOpen={lane.remoteLogoutDialog}
        remoteLogoutReason={lane.remoteLogout.reason}
        onAckRemoteLogout={lane.handleRemoteLogoutAck}
        robberyOpen={lane.robberyDialog}
        setRobberyOpen={v => { lane.setRobberyDialog(v); if (!v) lane.setCalculatedRobberyAmount(0); }}
        robberyAmount={lane.calculatedRobberyAmount}
        onConfirmRobbery={lane.confirmRobbery}
      />
      <POSLunchDialogs
        infoOpen={lane.lunchDialogOpen}
        setInfoOpen={lane.setLunchDialogOpen}
        shift={lane.todayShift}
        lockoutOpen={!!(lane.lunchState?.past && !lane.lunchOverrideApplied)}
        supId={lane.lunchOverrideId}
        setSupId={lane.setLunchOverrideId}
        pin={lane.lunchOverridePin}
        setPin={lane.setLunchOverridePin}
        error={lane.lunchOverrideError}
        onOverride={lane.handleLunchOverride}
        onLogout={lane.logout}
      />
    </>
  );
}