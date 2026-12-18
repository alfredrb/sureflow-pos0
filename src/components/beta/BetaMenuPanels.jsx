import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import TrainingGuideContent from "@/components/TrainingGuideContent";
import VersionLogDialog from "@/components/VersionLogDialog";
import POSHandoffNotesDialog from "@/components/pos/POSHandoffNotesDialog";
import POSFeedbackDialog from "@/components/pos/POSFeedbackDialog";
import POSReadinessChip from "@/components/pos/POSReadinessChip";
import RebootCountdownOverlay from "@/components/pos/RebootCountdownOverlay";

// What the beta menu opens: the standard register's own lane status, handoff notes,
// training guide, feedback, release notes and lane reboot.
export default function BetaMenuPanels({ panel, onClose, lane }) {
  const onOpenChange = (v) => { if (!v) onClose(); };
  return (
    <>
      <Dialog open={panel === "guide"} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>POS Training Guide</DialogTitle></DialogHeader>
          <TrainingGuideContent />
        </DialogContent>
      </Dialog>

      <Dialog open={panel === "status"} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg border-blue-500/30 bg-[#0a0e27] text-white">
          <DialogHeader><DialogTitle className="text-white">Lane Status</DialogTitle></DialogHeader>
          <POSReadinessChip
            relayPresent={lane.relayPresent}
            isOffline={lane.isOffline}
            catalogStale={lane.catalogStale}
            pendingCount={lane.pendingCount}
            lastSyncAt={lane.lastSyncAt}
          />
        </DialogContent>
      </Dialog>

      <POSHandoffNotesDialog open={panel === "handoff"} onOpenChange={onOpenChange} operator={lane.operator} />
      <VersionLogDialog open={panel === "version"} onOpenChange={onOpenChange} />
      <POSFeedbackDialog open={panel === "feedback"} onClose={onClose} operator={lane.operator} />
      <RebootCountdownOverlay open={panel === "reboot"} onClose={onClose} registerId={lane.registerId} />
    </>
  );
}