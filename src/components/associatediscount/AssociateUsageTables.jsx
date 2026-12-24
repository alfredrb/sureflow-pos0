import React from "react";
import MetricTable from "@/components/metrics/MetricTable";
import StoreTag from "@/components/metrics/StoreTag";

const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const Person = ({ name, id }) => (
  <span>{name}<span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{id}</span></span>
);

// The month by associate, by store and by who rang it for whom. `cap` is the monthly
// limit when the view covers every store, so what each associate has left can be shown.
export default function AssociateUsageTables({ report, month, cap, showStores, storeNames }) {
  const byAssociate = [
    { key: "associate", label: "Associate", align: "left", strong: true, cell: (a) => <Person name={a.name} id={a.id} /> },
    { key: "sales", label: "Sales", cell: (a) => a.sales },
    { key: "given", label: "Discount given", cell: (a) => money(a.given) },
    { key: "returned", label: "Given back", cell: (a) => money(a.returned) },
    { key: "net", label: "Net", strong: true, cell: (a) => money(a.net) },
    ...(cap > 0 ? [{ key: "left", label: "Left of limit", cell: (a) => money(Math.max(0, cap - a.net)) }] : []),
  ];
  const byStore = [
    {
      key: "store", label: "Store", align: "left", strong: true,
      cell: (s) => (s.store_id
        ? <span className="flex items-center gap-2"><StoreTag id={s.store_id} name={storeNames[s.store_id]} />{storeNames[s.store_id] || "Store"}</span>
        : "No store"),
    },
    { key: "net", label: "Cost of the discount", strong: true, cell: (s) => money(s.net) },
  ];
  const byPair = [
    { key: "cashier", label: "Rung by", align: "left", strong: true, cell: (p) => <Person name={p.cashier} id={p.cashierId} /> },
    { key: "associate", label: "For associate", align: "left", cell: (p) => <Person name={p.associate} id={p.associateId} /> },
    { key: "sales", label: "Sales", cell: (p) => p.sales },
    { key: "given", label: "Discount given", cell: (p) => money(p.given) },
  ];

  return (
    <>
      <MetricTable
        title="By associate"
        caption="Given back is the discount on items that were returned or exchanged. Net is what counts toward the monthly limit."
        columns={byAssociate} rows={report.associates} rowKey={(a) => a.id}
        empty={`Nobody used the associate discount in ${month}.`}
      />
      {showStores && report.stores.length > 1 && (
        <MetricTable title="By store" caption="What the discount cost each store, after returns." columns={byStore} rows={report.stores} rowKey={(s) => s.store_id || "none"} empty="" />
      )}
      <MetricTable
        title="Who rang it for whom"
        caption="How often each cashier rang the discount for each associate. The same pair again and again is worth a look."
        columns={byPair} rows={report.pairs} rowKey={(p) => p.key}
        empty={`No sales with the associate discount in ${month}.`}
      />
    </>
  );
}