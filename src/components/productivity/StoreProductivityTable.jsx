import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import StoreTag from "@/components/metrics/StoreTag";
import { MEASURE_COLUMNS } from "@/lib/laneMetrics";

// The same measures store by store, for the chain-wide view.
export default function StoreProductivityTable({ stores, storeNames }) {
  const columns = [
    {
      key: "store", label: "Store", align: "left",
      cell: (s) => (
        <div className="flex items-center gap-2">
          {s.store_id ? <StoreTag id={s.store_id} name={storeNames[s.store_id]} /> : null}
          <p className="font-medium text-foreground">{s.store_id ? storeNames[s.store_id] || `Store ${s.store_id}` : "No store"}</p>
        </div>
      ),
    },
    ...MEASURE_COLUMNS,
  ];
  return (
    <MetricTable
      title="By store"
      caption="Each store's own lanes for the month."
      columns={columns}
      rows={stores}
      rowKey={(s) => s.store_id || "none"}
      empty="No store rang a timed sale."
    />
  );
}