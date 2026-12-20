import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import StoreTag from "@/components/metrics/StoreTag";
import { MEASURE_COLUMNS } from "@/lib/laneMetrics";

// Every associate who rang a timed sale in the month, fastest scanner first.
export default function AssociateTable({ associates, showStore, storeNames, month }) {
  const columns = [
    {
      key: "associate", label: "Associate", align: "left",
      cell: (a) => (
        <div className="flex items-center gap-2">
          {showStore && a.store_id ? <StoreTag id={a.store_id} name={storeNames[a.store_id]} /> : null}
          <div>
            <p className="font-medium text-foreground">{a.name}</p>
            <p className="text-[11px] text-muted-foreground">{a.operator_id}</p>
          </div>
        </div>
      ),
    },
    ...MEASURE_COLUMNS,
  ];
  return (
    <MetricTable
      title="By associate"
      caption="Scans and transactions per hour are over the time each associate was on the register."
      columns={columns}
      rows={associates}
      rowKey={(a) => a.key}
      empty={`No associate rang a timed sale in ${month}.`}
    />
  );
}