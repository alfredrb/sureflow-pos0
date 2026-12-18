import React, { useEffect, useState } from "react";
import { base44, invalidateEntity } from "@/api/data";

// Requests this register has sent to a supervisor that nobody has answered yet.
export default function BetaActiveRequests({ registerId }) {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const load = async () => {
      invalidateEntity("OverrideRequest");
      setRequests(await base44.entities.OverrideRequest.filter({ register_id: registerId, status: "pending" }, "-created_date", 20));
    };
    load();
    const unsub = base44.entities.OverrideRequest.subscribe(() => load());
    return () => unsub();
  }, [registerId]);

  return (
    <aside className="hidden w-72 flex-shrink-0 flex-col border-l border-border bg-muted md:flex">
      <h2 className="px-5 py-4 text-lg font-medium text-foreground">Active requests ({requests.length})</h2>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {requests.length === 0 && (
          <p className="mt-10 text-center text-sm text-muted-foreground">No active requests at this time.</p>
        )}
        {requests.map(r => (
          <div key={r.id} className="rounded-lg bg-background p-3">
            <p className="text-sm font-semibold text-foreground">{r.action}</p>
            <p className="text-xs text-muted-foreground">
              Waiting for a supervisor{r.requested_by_operator_name ? ` · sent by ${r.requested_by_operator_name}` : ""}
            </p>
          </div>
        ))}
      </div>
    </aside>
  );
}