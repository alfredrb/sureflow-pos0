import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { listAll } from "@/lib/listAll";

// Live self-checkout feed for the Remote Workstation: each lane's customer state
// (keyed by register_id) and the assistance requests still waiting on an attendant.
export function useScoLaneFeed() {
  const [states, setStates] = useState({});
  const [requests, setRequests] = useState([]);

  const load = useCallback(async () => {
    try {
      const [displayRows, reqs] = await Promise.all([
        listAll(base44.entities.CustomerDisplayState),
        base44.entities.SCOAssistanceRequest.filter({ status: "pending" }, "-created_date", 50),
      ]);
      const st = {};
      displayRows.forEach((s) => { st[s.register_id] = s; });
      setStates(st);
      setRequests(reqs);
    } catch (e) {
      console.error("SCO lanes load error:", e);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubs = [];
    try {
      unsubs.push(base44.entities.CustomerDisplayState.subscribe(() => load()));
      unsubs.push(base44.entities.SCOAssistanceRequest.subscribe(() => load()));
    } catch {}
    return () => unsubs.forEach((u) => { try { u(); } catch {} });
  }, [load]);

  return { states, requests };
}