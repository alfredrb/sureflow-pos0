import React from "react";
import { RefreshCw } from "lucide-react";

const Banner = ({ tone, children }) => (
  <div className={`flex flex-shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-sm font-semibold ${tone}`}>{children}</div>
);
const chip = "flex items-center gap-1 rounded-full border border-current px-3 py-0.5 text-xs font-medium disabled:opacity-50";

// Lane state banners under the beta top bar: offline, CSM key, training, tax exempt,
// linked loyalty member and a sign-out the admin panel has asked for.
export default function BetaBanners({ lane }) {
  const { csmApproval, loyaltyMember, loyaltyAppliedAmount, remoteLogout } = lane;
  const endCsm = () => {
    lane.endCsmApproval("by operator");
    lane.toast({ title: "CSM Approval Ended", description: "The lane is back to normal authorization." });
  };
  return (
    <>
      {lane.isOffline && (
        <Banner tone="bg-critical text-critical-foreground">
          <span>Offline. Cash and check only. Sales are saved on this lane.</span>
          {lane.pendingCount > 0 && <span>{lane.pendingCount} waiting to upload</span>}
          {lane.catalogStale && <span>Prices over 24 hours old</span>}
          <button type="button" onClick={lane.retryRelaySync} disabled={lane.relaySyncing} className={chip}>
            <RefreshCw className={`h-3 w-3 ${lane.relaySyncing ? "animate-spin" : ""}`} /> Retry now
          </button>
        </Banner>
      )}
      {csmApproval && (
        <Banner tone="bg-brand text-brand-foreground">
          <span>CSM approved by {csmApproval.name}. Ends when this sale completes.</span>
          <button type="button" onClick={endCsm} className={chip}>Turn off</button>
        </Banner>
      )}
      {lane.trainingMode && (
        <Banner tone="bg-warning text-warning-foreground">
          Training mode. Transactions are not recorded{lane.trainingLocked ? " (locked)" : ""}.
        </Banner>
      )}
      {lane.taxExemptAppliedId && <Banner tone="bg-success text-success-foreground">Tax exempt: {lane.taxExemptAppliedId}</Banner>}
      {loyaltyMember && (
        <Banner tone="bg-brand/10 text-brand">
          <span>Loyalty: {loyaltyMember.name} ({loyaltyMember.loyalty_id})</span>
          {loyaltyAppliedAmount > 0 && <span>-${loyaltyAppliedAmount.toFixed(2)} rewards applied</span>}
          <button type="button" onClick={() => { lane.setLoyaltyMember(null); lane.setLoyaltyAppliedAmount(0); }} className={chip}>Remove</button>
        </Banner>
      )}
      {remoteLogout.requested && lane.cart.length > 0 && (
        <Banner tone="bg-foreground text-background">
          Sign-out requested: {remoteLogout.reason || "an admin asked this lane to sign out"}. Finish this sale to sign out.
        </Banner>
      )}
    </>
  );
}