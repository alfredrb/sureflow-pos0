import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { storeToday } from "@/lib/storeDate";
import { daysBack } from "@/lib/betaReport";

const PRESETS = [7, 30, 90];

// Dates the beta report covers: two dates, or one tap for the last 7, 30 or 90 days.
export default function BetaReportRangeBar({ range, onChange }) {
  const today = storeToday();
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs font-medium text-muted-foreground">
        From
        <Input type="date" value={range.from} max={range.to || today}
          onChange={(e) => onChange({ ...range, from: e.target.value })}
          className="mt-1 w-40 bg-card text-foreground" />
      </label>
      <label className="text-xs font-medium text-muted-foreground">
        To
        <Input type="date" value={range.to} min={range.from} max={today}
          onChange={(e) => onChange({ ...range, to: e.target.value })}
          className="mt-1 w-40 bg-card text-foreground" />
      </label>
      {PRESETS.map((days) => {
        const active = range.from === daysBack(days) && range.to === today;
        return (
          <Button key={days} size="sm" variant={active ? "default" : "outline"}
            className={active ? "h-9" : "h-9 bg-card"}
            onClick={() => onChange({ from: daysBack(days), to: today })}>
            {days} days
          </Button>
        );
      })}
    </div>
  );
}