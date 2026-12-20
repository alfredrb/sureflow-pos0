import React from "react";
import BetaLaneRow from "@/components/betareport/BetaLaneRow";

const HEADS = ["Standard sales", "Standard revenue", "Beta sales", "Beta revenue"];

// The same comparison lane by lane, beside the beta setting each lane has now.
export default function BetaLaneTable({ lanes, showStore, storeNames, betaStores }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-3.5">
        <p className="text-sm font-semibold text-foreground">By lane</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Each lane that rang a sale in these dates, with the beta setting it has now.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-3 text-left font-medium">Lane</th>
              <th className="px-3 py-3 text-left font-medium">Beta setting</th>
              {HEADS.map((h) => <th key={h} className="whitespace-nowrap px-3 py-3 text-right font-medium">{h}</th>)}
              <th className="whitespace-nowrap px-5 py-3 text-right font-medium">Beta share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {lanes.map((lane) => (
              <BetaLaneRow key={lane.register_id} lane={lane} showStore={showStore} storeName={storeNames[lane.store_id]} storeOn={betaStores.has(lane.register?.store_id)} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}