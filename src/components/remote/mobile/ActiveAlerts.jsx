import React, { useState } from "react";
import { CheckCheck, CircleCheck } from "lucide-react";
import AlertCard from "@/components/remote/mobile/AlertCard";

// The alert groups, drawn on the blue band. "Acknowledge all" needs a second tap,
// the same guard the desktop banners use.
export default function ActiveAlerts({ groups }) {
  const [confirming, setConfirming] = useState(null);

  if (groups.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-brand-foreground/30 px-4 py-3.5 text-sm font-medium text-brand-foreground">
        <CircleCheck className="w-5 h-5 flex-shrink-0" /> No active alerts
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section key={g.key}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-foreground">{g.label} ({g.total})</h3>
            {g.onAckAll && g.total > 1 && (
              <button type="button" onBlur={() => setConfirming(null)}
                onClick={() => { if (confirming === g.key) g.onAckAll(); setConfirming(confirming === g.key ? null : g.key); }}
                className="flex items-center gap-1 text-xs font-bold text-brand-foreground underline underline-offset-4">
                <CheckCheck className="w-3.5 h-3.5" />
                {confirming === g.key ? `Tap again to acknowledge all ${g.total}` : "Acknowledge all"}
              </button>
            )}
          </div>
          <div className="space-y-2.5">
            {g.items.map((a) => <AlertCard key={a.id} alert={a} tone={g.tone} />)}
          </div>
        </section>
      ))}
    </div>
  );
}