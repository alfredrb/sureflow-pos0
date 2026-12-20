import React from "react";
import MetricTile from "@/components/metrics/MetricTile";
import { clock, duration, rate } from "@/lib/laneMetrics";
import { whole } from "@/lib/betaReport";

// The month's figures over every timed sale in view: one store, or the whole chain.
export default function ProductivityTiles({ overall, associates, month }) {
  const { totals } = overall;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <MetricTile accent label="Scans per hour" value={rate(overall.scansPerHour, 0)} sub="Items rung per hour on the register" />
        <MetricTile label="Transactions per hour" value={rate(overall.salesPerHour)} sub="Sales per hour on the register" />
        <MetricTile label="Checkout speed" value={clock(overall.checkoutSeconds)} sub="Average, first item to sale complete" />
        <MetricTile label="Scans per minute" value={rate(overall.scansPerMinute)} sub="While scanning, before payment" />
        <MetricTile label="Items per sale" value={rate(overall.itemsPerSale)} sub="Average basket" />
        <MetricTile label="Time to take payment" value={clock(overall.tenderSeconds)} sub="Average, payment opened to sale complete" />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {totals.sales === 0
          ? `No timed sales in ${month}.`
          : `${whole(totals.sales)} sales and ${whole(totals.scans)} scans in ${duration(overall.onRegister)} on the register, by ${whole(associates)} ${associates === 1 ? "associate" : "associates"}.`}
      </p>
    </div>
  );
}