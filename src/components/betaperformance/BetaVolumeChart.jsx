import React from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "@/components/metrics/ChartCard";
import { CHART } from "@/lib/chartStyle";
import { money, whole } from "@/lib/betaReport";

// Total sales volume day by day: revenue on each register screen, stacked, with the
// number of sales drawn across it.
export default function BetaVolumeChart({ days }) {
  const sold = days.some((d) => d.sales > 0);
  return (
    <ChartCard
      title="Sales volume"
      caption="Revenue by day on each register screen, stacked to the day's total, with the number of sales."
      empty={sold ? "" : "No sales on these lanes in these dates."}
    >
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={days} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={CHART.tick} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis yAxisId="revenue" tick={CHART.tick} tickLine={false} axisLine={false} width={56} tickFormatter={(v) => `$${whole(v)}`} />
          <YAxis yAxisId="sales" orientation="right" tick={CHART.tick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
          <Tooltip contentStyle={CHART.tooltip} formatter={(v, name) => (name === "Sales" ? whole(v) : money(v))} />
          <Legend wrapperStyle={CHART.legend} />
          <Bar yAxisId="revenue" stackId="revenue" name="Standard register" dataKey="standardRevenue" fill={CHART.standardFill} maxBarSize={28} isAnimationActive={false} />
          <Bar yAxisId="revenue" stackId="revenue" name="Beta register" dataKey="betaRevenue" fill={CHART.beta} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          <Line yAxisId="sales" name="Sales" dataKey="sales" stroke={CHART.ink} strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}