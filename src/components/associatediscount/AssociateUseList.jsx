import React, { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/data";
import { Button } from "@/components/ui/button";
import MetricTable from "@/components/metrics/MetricTable";
import StoreTag from "@/components/metrics/StoreTag";
import { usesQuery } from "@/lib/associateDiscountReport";

const PAGE = 25;
const money = (n) => `$${Number(n || 0).toFixed(2)}`;

// Every sale the discount was given on in the month, newest first, a page at a time.
// `tag` names the month and stores in view: the list starts again when it changes.
export default function AssociateUseList({ month, access, tag, showStore, storeNames }) {
  const [list, setList] = useState({ items: [], cursor: null, more: false });
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const load = async (cursor) => {
    const run = ++latest.current;
    setLoading(true);
    try {
      const page = await base44.entities.Transaction.filter(usesQuery(month, access), { sort: "-created_date", limit: PAGE, ...(cursor ? { cursor } : {}) });
      // Only the newest request is shown, so a slow answer for another month is dropped.
      if (run !== latest.current) return;
      setList((prev) => ({ items: cursor ? [...prev.items, ...page.items] : page.items, cursor: page.next_cursor, more: !!page.has_more }));
    } finally {
      if (run === latest.current) setLoading(false);
    }
  };
  useEffect(() => { load(null); }, [tag]);

  const columns = [
    { key: "when", label: "When", align: "left", cell: (t) => new Date(t.sale_date || t.created_date).toLocaleString() },
    ...(showStore ? [{ key: "store", label: "Store", align: "left", cell: (t) => (t.store_id ? <StoreTag id={t.store_id} name={storeNames[t.store_id]} /> : "") }] : []),
    { key: "lane", label: "Lane", align: "left", cell: (t) => t.register_id },
    { key: "cashier", label: "Rung by", align: "left", cell: (t) => t.operator_name || t.operator_id },
    { key: "associate", label: "For associate", align: "left", strong: true, cell: (t) => t.associate_name || t.associate_operator_id },
    { key: "total", label: "Sale total", cell: (t) => money(t.total) },
    { key: "off", label: "Discount", strong: true, cell: (t) => money(t.associate_discount_amount) },
    { key: "id", label: "Transaction", cell: (t) => <span className="font-mono text-xs">{t.transaction_id}</span> },
  ];

  return (
    <div className="space-y-3">
      <MetricTable
        title="Sales with the discount"
        caption="Newest first. Open a sale in Transactions to see its items."
        columns={columns} rows={list.items} rowKey={(t) => t.id}
        empty={loading ? "Loading..." : "No sales with the associate discount in this month."}
      />
      {list.more && (
        <div className="flex justify-center">
          <Button variant="outline" className="bg-card" disabled={loading} onClick={() => load(list.cursor)}>{loading ? "Loading..." : "Load more"}</Button>
        </div>
      )}
    </div>
  );
}