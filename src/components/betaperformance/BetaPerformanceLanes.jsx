import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import StoreTag from "@/components/metrics/StoreTag";
import { betaModeLabel } from "@/lib/betaLane";
import { clock, rate } from "@/lib/laneMetrics";
import { money, share, whole } from "@/lib/betaReport";

// Each lane running the beta now, with what it rang on the beta in the dates and how
// its speed compares with the standard register on the same lane.
export default function BetaPerformanceLanes({ lanes, showStore, storeNames }) {
  const columns = [
    {
      key: "lane", label: "Lane", align: "left",
      cell: (l) => (
        <div className="flex items-center gap-2">
          {showStore ? <StoreTag id={l.register.store_id} name={storeNames[l.register.store_id]} /> : null}
          <div>
            <p className="font-medium text-foreground">{l.register.name || l.register.register_id}</p>
            <p className="text-[11px] text-muted-foreground">{l.register.register_id}</p>
          </div>
        </div>
      ),
    },
    { key: "setting", label: "Beta setting", align: "left", cell: (l) => betaModeLabel(l.register) },
    { key: "sales", label: "Beta sales", cell: (l) => whole(l.beta.completed), strong: true },
    { key: "revenue", label: "Beta revenue", cell: (l) => money(l.beta.completedRevenue) },
    { key: "betaSpeed", label: "Beta checkout", cell: (l) => clock(l.beta.checkoutSeconds), strong: true },
    { key: "standardSpeed", label: "Standard checkout", cell: (l) => clock(l.standard.checkoutSeconds) },
    { key: "scans", label: "Beta scans / minute", cell: (l) => rate(l.beta.scansPerMinute) },
    { key: "share", label: "Beta share", cell: (l) => share(l.beta.completed, l.beta.completed + l.standard.completed) },
  ];
  return (
    <MetricTable
      title="By lane"
      caption="Every lane running the beta now, whether or not it rang a sale in these dates."
      columns={columns}
      rows={lanes}
      rowKey={(l) => l.key}
      empty="No lane is running the beta."
    />
  );
}