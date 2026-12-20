import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import { clock } from "@/lib/laneMetrics";
import { whole } from "@/lib/betaReport";

const COLUMNS = [
  {
    key: "attendant", label: "Attendant", align: "left",
    cell: (a) => (
      <div>
        <p className="font-medium text-foreground">{a.name}</p>
        {a.id ? <p className="text-[11px] text-muted-foreground">{a.id}</p> : null}
      </div>
    ),
  },
  { key: "handled", label: "Interactions", cell: (a) => whole(a.handled), strong: true },
  { key: "average", label: "Average time", cell: (a) => clock(a.average) },
  { key: "longest", label: "Longest", cell: (a) => clock(a.longest || null) },
];

// Self-checkout alerts by the attendant who cleared them.
export default function ScoAttendantTable({ attendants }) {
  return (
    <MetricTable
      title="By attendant"
      caption="Who cleared the alerts, busiest first."
      columns={COLUMNS}
      rows={attendants}
      rowKey={(a) => a.id || "none"}
      empty="No attendant cleared an alert."
    />
  );
}