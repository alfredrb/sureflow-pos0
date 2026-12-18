import React, { useState } from "react";
import { Users } from "lucide-react";
import useScoAttendantLanes from "@/hooks/useScoAttendantLanes";
import SCOAttendantApproveDialog from "@/components/pos/SCOAttendantApproveDialog";
import { setLanePaused, setLaneClosed } from "@/lib/scoLaneControl";
import BetaScoStats from "@/components/beta/modes/BetaScoStats";
import BetaScoLaneCard from "@/components/beta/modes/BetaScoLaneCard";
import BetaEmpty from "@/components/beta/modes/BetaEmpty";

// Self-checkout oversight on the beta register: every lane this register oversees, its
// live state, and approve or release for a lane waiting on help. Same lane feed and
// lane controls as the standard register's Self-Checkout tab.
export default function BetaScoLanes({ lane }) {
  const { registerId, operator } = lane;
  const { lanes, requests, states, reload, pending } = useScoAttendantLanes(registerId);
  const [action, setAction] = useState(null); // { request, status }
  const control = (fn) => async (...args) => { await fn(...args); reload(); };

  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
      <BetaScoStats lanes={lanes} states={states} pending={pending} />
      {lanes.length === 0 ? (
        <BetaEmpty icon={Users} title="No self-checkout lanes assigned" hint={`On each self-checkout lane, set "Overseen by" to ${registerId} in Registers.`} />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lanes.map(l => (
            <BetaScoLaneCard
              key={l.id}
              lane={l}
              state={states[l.register_id]}
              request={requests.find(q => q.register_id === l.register_id)}
              onApprove={(req) => setAction({ request: req, status: "approved" })}
              onRelease={(req) => setAction({ request: req, status: "released" })}
              onPause={control(() => setLanePaused(l, true, operator))}
              onResume={control(() => setLanePaused(l, false, operator))}
              onCloseLane={control((reason) => setLaneClosed(l, true, { reason, attendant: operator }))}
              onOpenLane={control(() => setLaneClosed(l, false, { attendant: operator }))}
            />
          ))}
        </div>
      )}
      {action && (
        <SCOAttendantApproveDialog
          action={action}
          operator={operator}
          onClose={() => setAction(null)}
          onResolved={() => { setAction(null); reload(); }}
        />
      )}
    </div>
  );
}