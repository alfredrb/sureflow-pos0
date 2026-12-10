import React, { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import MobileHeader from "@/components/remote/mobile/MobileHeader";
import TeamTab from "@/components/remote/mobile/TeamTab";
import RegistersTab from "@/components/remote/mobile/RegistersTab";
import AlertsBottomSheet from "@/components/remote/mobile/AlertsBottomSheet";
import RegisterDetailSheet from "@/components/remote/mobile/RegisterDetailSheet";
import { useScoLaneFeed } from "@/hooks/useScoLaneFeed";
import { buildAlertGroups, buildStaffing } from "@/lib/remoteMobile";

// Refresh shows the page spinner, which remounts this view. Remember the open tab.
let lastTab = "team";

// Phone layout of the Remote Workstation: a Team view (staffing coverage and who is
// signed on) and a Registers view (active alerts, then every lane as a tile). It adds
// no data of its own beyond the self-checkout feed the desktop section also reads.
export default function RemoteMobileView(p) {
  const [tab, setTabState] = useState(lastTab);
  const [detailId, setDetailId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const { states, requests } = useScoLaneFeed();

  const setTab = (t) => { lastTab = t; setTabState(t); };
  const laneIds = new Set(p.scoLanes.map((l) => l.register_id));
  const scoPending = requests.filter((q) => laneIds.has(q.register_id));
  // The id outlives the sheet closing, so its content stays put while it slides away.
  const detail = p.registers.find((r) => r.id === detailId) || null;
  const openDetail = (reg) => { if (reg) { setDetailId(reg.id); setDetailOpen(true); } };
  const openLane = (registerId) => openDetail(p.registers.find((r) => r.register_id === registerId));

  const registerInfo = (reg) => ({
    tx: p.getRegisterTransaction(reg.register_id),
    pending: p.getRegisterPendingRequests(reg.register_id),
    currentOp: p.getCurrentOperator(reg.register_id),
    activeTx: p.getActiveTransaction(reg.register_id),
  });

  const groups = buildAlertGroups({ ...p, scoPending }, {
    approve: p.onApprove, decline: p.onDecline, ackCashRequest: p.onAckCashRequest,
    ackAudits: p.onAckAudits, ackRobberies: p.onAckRobberies, viewLane: openLane,
  });
  const alertCount = groups.filter((g) => !g.informational).reduce((n, g) => n + g.total, 0);
  const staffing = buildStaffing(p);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-1 flex-col bg-muted font-body">
        <MobileHeader tab={tab} onTab={setTab} autoRefresh={p.autoRefresh} onToggleAutoRefresh={p.onToggleAutoRefresh}
          onRefresh={p.onRefresh} lastRefresh={p.lastRefresh} pendingCount={p.pendingRequests.length} alertCount={alertCount} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }} className="flex flex-1 flex-col">
            {tab === "team" ? (
              <>
                <TeamTab staffing={staffing} onOpen={openDetail} onLogout={p.onLogout} onViewRegisters={() => setTab("registers")} />
                <AlertsBottomSheet groups={groups} count={alertCount} />
              </>
            ) : (
              <RegistersTab groups={groups} alertCount={alertCount} scoLanes={p.scoLanes} cashieredRegisters={p.cashieredRegisters}
                states={states} scoPending={scoPending} registerInfo={registerInfo} onOpen={openDetail} />
            )}
          </motion.div>
        </AnimatePresence>

        <RegisterDetailSheet open={detailOpen && !!detail} reg={detail} onClose={() => setDetailOpen(false)}
          info={detail ? registerInfo(detail) : {}}
          scoState={detail ? states[detail.register_id] : null}
          scoRequest={detail ? scoPending.find((q) => q.register_id === detail.register_id) : null}
          csmApproval={detail ? p.csmApprovedRegisters[detail.register_id] : null}
          onTogglePause={p.onTogglePause} onLogout={p.onLogout} onViewTx={p.onViewTx} />
      </div>
    </MotionConfig>
  );
}