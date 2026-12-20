import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currentMonth, monthLabel, shiftMonth } from "@/lib/productivity";

// The month the report covers, stepped one month at a time up to this month.
export default function MonthBar({ month, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" className="bg-card" aria-label="Previous month" onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft />
      </Button>
      <p className="min-w-36 text-center text-sm font-semibold text-foreground">{monthLabel(month)}</p>
      <Button variant="outline" size="icon" className="bg-card" aria-label="Next month" disabled={month >= currentMonth()} onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}