import React from "react";
import MetricTile from "@/components/metrics/MetricTile";
import { clock, rate } from "@/lib/laneMetrics";
import { whole } from "@/lib/betaReport";

const average = (channel) => (channel.count > 0 ? `Average ${clock(channel.average)}` : "None with a time recorded");

// Self-checkout alerts for the month: how many an attendant cleared and how long they took.
export default function ScoAssistTiles({ alerts }) {
  const aside = [
    alerts.withdrawn > 0 ? `${whole(alerts.withdrawn)} withdrawn by the customer` : "",
    alerts.waiting > 0 ? `${whole(alerts.waiting)} still waiting` : "",
  ].filter(Boolean).join(", ");
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <MetricTile accent label="Interactions" value={whole(alerts.handled)} sub={aside || "Alerts an attendant cleared"} />
        <MetricTile label="Interaction time" value={clock(alerts.average)} sub="Average, alert raised to cleared" />
        <MetricTile label="Longest" value={clock(alerts.longest || null)} sub="Longest a lane stood locked" />
        <MetricTile label="Per 100 sales" value={rate(alerts.per100)} sub={alerts.scoSales > 0 ? `${whole(alerts.scoSales)} self-checkout sales` : "No self-checkout sales counted"} />
        <MetricTile label="Cleared at the lane" value={whole(alerts.atLane.count)} sub={average(alerts.atLane)} />
        <MetricTile label="Cleared from the station" value={whole(alerts.remote.count)} sub={average(alerts.remote)} />
      </div>
      {alerts.timed < alerts.handled ? (
        <p className="mt-3 text-xs text-muted-foreground">
          A time is recorded on {whole(alerts.timed)} of the {whole(alerts.handled)} interactions. The times above are over those.
        </p>
      ) : null}
    </div>
  );
}