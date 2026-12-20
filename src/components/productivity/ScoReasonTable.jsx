import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import { clock } from "@/lib/laneMetrics";
import { whole } from "@/lib/betaReport";

const COLUMNS = [
  { key: "reason", label: "Why the lane called", align: "left", cell: (r) => <span className="font-medium text-foreground">{r.label}</span> },
  { key: "handled", label: "Interactions", cell: (r) => whole(r.handled), strong: true },
  { key: "withdrawn", label: "Withdrawn", cell: (r) => whole(r.withdrawn) },
  { key: "average", label: "Average time", cell: (r) => clock(r.average) },
  { key: "longest", label: "Longest", cell: (r) => clock(r.longest || null) },
];

// Self-checkout alerts by what set them off.
export default function ScoReasonTable({ reasons }) {
  return (
    <MetricTable
      title="By reason"
      caption="What locked the lane, most frequent first."
      columns={COLUMNS}
      rows={reasons}
      rowKey={(r) => r.reason}
      empty="No alerts."
    />
  );
}