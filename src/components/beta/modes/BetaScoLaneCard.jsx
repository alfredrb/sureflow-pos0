import React from "react";
import { Button } from "@/components/ui/button";
import { SCO_REASONS, SUPERVISOR_REQUIRED } from "@/lib/scoAssist";
import BetaScoLaneControls from "@/components/beta/modes/BetaScoLaneControls";
import BetaScoLiveCart from "@/components/beta/modes/BetaScoLiveCart";

// Where the lane is right now, most urgent first.
const statusOf = (lane, state, request) => {
  const total = `$${(state?.total || 0).toFixed(2)}`;
  if (request) return { label: "Needs help", tone: "bg-warning text-warning-foreground" };
  if (lane.sco_closed) return { label: "Closed", tone: "bg-critical text-critical-foreground" };
  if (lane.paused) return { label: "Paused", tone: "bg-foreground text-background" };
  if (state?.lane_phase === "paying") return { label: `Paying ${total}`, tone: "bg-success text-success-foreground" };
  if (state?.mode === "sale") return { label: `In sale ${total}`, tone: "bg-brand text-brand-foreground" };
  return { label: "Idle", tone: "bg-muted text-muted-foreground" };
};

// One overseen self-checkout lane on the beta register: its state, a waiting request
// with approve and release, the lane controls and the live cart.
export default function BetaScoLaneCard({ lane, state, request, onApprove, onRelease, ...controls }) {
  const status = statusOf(lane, state, request);
  // Recalled and blocked items need a supervisor, and a serial has to be keyed at the lane.
  const canApprove = request && !SUPERVISOR_REQUIRED.includes(request.reason) && request.reason !== "serialized";
  return (
    <div className={`flex flex-col gap-3 rounded-xl bg-card p-4 ${request ? "border-2 border-warning" : "border border-border"}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-lg font-semibold text-foreground">
          {lane.name} <span className="font-mono text-sm font-normal text-muted-foreground">{lane.register_id}</span>
        </p>
        <span className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${status.tone}`}>{status.label}</span>
      </div>
      {request && (
        <div className="space-y-3">
          <p className="text-base text-foreground">
            {SCO_REASONS[request.reason] || request.reason}
            {request.product_name ? `: ${request.product_name}` : ""}
            {request.detail ? ` (${request.detail})` : ""}
          </p>
          {request.reason === "serialized" && (
            <p className="text-sm text-muted-foreground">A serial number is needed. Walk over and enter it at the lane, or release the lane.</p>
          )}
          <div className="flex gap-3">
            {canApprove && (
              <Button className="h-12 flex-1 rounded-full bg-brand text-base text-brand-foreground hover:bg-brand/90" onClick={() => onApprove(request)}>Approve</Button>
            )}
            <Button variant="outline" className="h-12 flex-1 rounded-full text-base" onClick={() => onRelease(request)}>Release lane</Button>
          </div>
        </div>
      )}
      <BetaScoLaneControls lane={lane} {...controls} />
      <BetaScoLiveCart state={state} />
    </div>
  );
}