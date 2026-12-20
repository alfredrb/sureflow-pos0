// The admin panel's own colors, in the form a chart takes them.
export const CHART = {
  beta: "hsl(var(--brand))",
  standard: "hsl(var(--muted-foreground))",
  standardFill: "hsl(var(--foreground) / 0.3)",
  ink: "hsl(var(--foreground))",
  grid: "hsl(var(--border))",
  tick: { fontSize: 11, fill: "hsl(var(--muted-foreground))" },
  legend: { fontSize: 12 },
  tooltip: {
    fontSize: 12,
    borderRadius: 12,
    border: "1px solid hsl(var(--border))",
    background: "hsl(var(--card))",
    color: "hsl(var(--card-foreground))",
  },
};