import React from "react";
import MetricTile from "@/components/metrics/MetricTile";
import VendorTables from "@/components/vendor/VendorTables";
import { money } from "@/lib/vendorPortal";

// What a signed-in vendor sees: their own company's figures, worked out on the server.
export default function VendorReport({ report }) {
  const { totals, days } = report;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricTile label="Sales" value={money(totals.sales)} sub={`Last ${days} days, before tax`} accent />
        <MetricTile label="Units sold" value={totals.units_sold.toLocaleString()}
          sub={`${totals.orders.toLocaleString()} sale${totals.orders === 1 ? "" : "s"}`} />
        <MetricTile label="Units returned" value={totals.units_returned.toLocaleString()} sub={`${money(totals.returns)} refunded, before tax`} />
        <MetricTile label="Products" value={totals.products} sub="On file for your company" />
      </div>
      <VendorTables report={report} />
    </>
  );
}