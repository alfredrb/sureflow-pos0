import React from "react";
import moment from "moment";
import MetricTable from "@/components/metrics/MetricTable";
import { money } from "@/lib/vendorPortal";

const statusOf = (p) => (p.recalled ? "Recalled" : p.status === "discontinued" ? "Discontinued" : "Active");

const PRODUCT_COLUMNS = [
  { key: "name", label: "Item", align: "left", strong: true, cell: (p) => p.name },
  { key: "sku", label: "SKU", align: "left", cell: (p) => p.sku },
  { key: "store", label: "Store", align: "left", cell: (p) => p.store_id || "All stores" },
  { key: "price", label: "Price", cell: (p) => money(p.price) },
  { key: "stock", label: "In stock", cell: (p) => Number(p.stock_qty).toLocaleString() },
  { key: "status", label: "Status", cell: statusOf },
];

const ITEM_COLUMNS = [
  { key: "name", label: "Item", align: "left", strong: true, cell: (i) => i.name },
  { key: "units", label: "Units sold", cell: (i) => i.units_sold.toLocaleString() },
  { key: "sales", label: "Sales", cell: (i) => money(i.sales) },
  { key: "returned", label: "Units returned", cell: (i) => i.units_returned.toLocaleString() },
];

const SALE_COLUMNS = [
  { key: "when", label: "Date", align: "left", cell: (s) => moment(s.when).format("MMM D, YYYY h:mm A") },
  { key: "lines", label: "Your items", align: "left", cell: (s) => s.lines },
  { key: "amount", label: "Amount", strong: true, cell: (s) => money(s.amount) },
];

// The three lists a vendor sees: their products, how each sold, and the latest sales.
export default function VendorTables({ report }) {
  const period = `last ${report.days} days`;
  return (
    <>
      <MetricTable title="Your products" caption="Price and stock on hand right now"
        columns={PRODUCT_COLUMNS} rows={report.products} rowKey={(p) => report.products.indexOf(p)}
        empty="No products are on file for your company yet." />
      <MetricTable title="Sales by item"
        caption={`Before tax, ${period}. Units returned counts refunds, not items swapped in an exchange.`}
        columns={ITEM_COLUMNS} rows={report.items} rowKey={(i) => i.sku}
        empty="No products are on file for your company yet." />
      <MetricTable title="Recent sales" caption={`The latest sales that included your items, ${period}`}
        columns={SALE_COLUMNS} rows={report.recent} rowKey={(s) => report.recent.indexOf(s)}
        empty={`None of your items sold in the ${period}.`} />
    </>
  );
}