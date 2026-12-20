import React from "react";
import ScoAssistTiles from "@/components/productivity/ScoAssistTiles";
import ScoReasonTable from "@/components/productivity/ScoReasonTable";
import ScoAttendantTable from "@/components/productivity/ScoAttendantTable";

// The self-checkout part of the productivity report: every time a lane locked and
// called for an attendant in the month.
export default function ScoAssistSection({ alerts, month }) {
  const raised = alerts.handled + alerts.withdrawn + alerts.waiting;
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">Self-checkout alerts</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Each time a self-checkout lane locked and called for an attendant.</p>
      </div>
      {raised === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground shadow-sm">
          No self-checkout lane called for an attendant in {month}.
        </div>
      ) : (
        <>
          <ScoAssistTiles alerts={alerts} />
          <div className="grid gap-6 xl:grid-cols-2">
            <ScoReasonTable reasons={alerts.reasons} />
            <ScoAttendantTable attendants={alerts.attendants} />
          </div>
        </>
      )}
    </section>
  );
}