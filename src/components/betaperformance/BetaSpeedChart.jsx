import React from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "@/components/metrics/ChartCard";
import { CHART } from "@/lib/chartStyle";
import { clock } from "@/lib/laneMetrics";

// Average time to check a customer out, day by day, on each register screen.
export default function BetaSpeedChart({ days }) {
  const timed = days.some((d) => d.betaSeconds != null || d.standardSeconds != null);
  return (
    <ChartCard
      title="Transaction speed"
      caption="Average time from the first item to the sale being completed, by day. Lower is faster."
      empty={timed ? "" : "No timed sales on these lanes in these dates."}
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={days} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={CHART.tick} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={CHART.tick} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => clock(v)} />
          <Tooltip contentStyle={CHART.tooltip} formatter={(v) => clock(v)} />
          <Legend wrapperStyle={CHART.legend} />
          <Line name="Beta register" dataKey="betaSeconds" stroke={CHART.beta} strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
          <Line name="Standard register" dataKey="standardSeconds" stroke={CHART.standard} strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}