import React from "react";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import RegisterStatusCard from "@/components/remote/RegisterStatusCard";
import SCOLaneCard from "@/components/remote/SCOLaneCard";

// Bottom sheet for one lane. A cashiered register shows the full register card with
// its Pause and Logout controls; a self-checkout lane shows its live cart.
export default function RegisterDetailDrawer({ reg, onClose, info, scoState, scoRequest, csmApproval, onTogglePause, onLogout, onViewTx }) {
  return (
    <Drawer open={!!reg} onOpenChange={(open) => { if (!open) onClose(); }} shouldScaleBackground={false}>
      <DrawerContent className="max-h-[88vh] rounded-t-3xl">
        <DrawerTitle className="sr-only">{reg?.name || "Register"}</DrawerTitle>
        <DrawerDescription className="sr-only">Register status and controls</DrawerDescription>
        {reg && (
          <div className="overflow-y-auto px-4 pt-4 pb-8">
            {reg.feature_self_checkout ? (
              <SCOLaneCard lane={reg} state={scoState} request={scoRequest} />
            ) : (
              <RegisterStatusCard flat reg={reg} {...info} csmApproval={csmApproval}
                onTogglePause={onTogglePause} onLogout={onLogout} onViewTx={onViewTx} />
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}