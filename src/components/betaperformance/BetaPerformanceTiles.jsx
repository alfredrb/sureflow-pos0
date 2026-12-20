import React from "react";
import MetricTile from "@/components/metrics/MetricTile";
import { clock, rate } from "@/lib/laneMetrics";
import { money, share, whole } from "@/lib/betaReport";

const versus = (text) => `Standard register ${text}`;
const averageSale = (side) => (side.completed > 0 ? money(side.completedRevenue / side.completed) : "—");

// The beta register's figures for the dates, each beside the standard register's on the
// same lanes.
export default function BetaPerformanceTiles({ report }) {
  const { beta, standard } = report.totals;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <MetricTile label="Lanes on the beta" value={whole(report.lanes.length)} sub={`Of ${whole(report.cashierLanes)} cashier ${report.cashierLanes === 1 ? "lane" : "lanes"}`} />
      <MetricTile accent label="Beta sales" value={whole(beta.completed)} sub={`${money(beta.completedRevenue)}, ${share(beta.completed, beta.completed + standard.completed)} of these lanes' sales`} />
      <MetricTile label="Checkout speed" value={clock(beta.checkoutSeconds)} sub={versus(clock(standard.checkoutSeconds))} />
      <MetricTile label="Scans per minute" value={rate(beta.scansPerMinute)} sub={versus(rate(standard.scansPerMinute))} />
      <MetricTile label="Time to take payment" value={clock(beta.tenderSeconds)} sub={versus(clock(standard.tenderSeconds))} />
      <MetricTile label="Average sale" value={averageSale(beta)} sub={versus(averageSale(standard))} />
    </div>
  );
}