import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Gauge } from "lucide-react";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { storeToday } from "@/lib/storeDate";
import { daysBack } from "@/lib/betaReport";
import { betaStoreSet } from "@/lib/betaLane";
import { loadBetaPerformance } from "@/lib/betaPerformance";
import BetaReportRangeBar from "@/components/betareport/BetaReportRangeBar";
import BetaPerformanceTiles from "@/components/betaperformance/BetaPerformanceTiles";
import BetaSpeedChart from "@/components/betaperformance/BetaSpeedChart";
import BetaVolumeChart from "@/components/betaperformance/BetaVolumeChart";
import BetaPerformanceLanes from "@/components/betaperformance/BetaPerformanceLanes";

const NOTE = "rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground shadow-sm";

// HQ's view of the beta rollout: speed and sales volume on the lanes running the beta
// register now.
export default function AdminBetaPerformance() {
  const [range, setRange] = useState({ from: daysBack(30), to: storeToday() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { access, baseAccess, adminOperator, isChainWide, stores, loadingStores } = useStoreScope();
  const scopeKey = access.storeScope === "all" ? "all" : (access.storeScope || []).join(",");
  const rangeOk = !!range.from && !!range.to && range.from <= range.to;
  const storeNames = useMemo(() => Object.fromEntries((stores || []).map((s) => [s.store_number, s.name])), [stores]);
  // The stores with the beta switched on. Flipping a store's switch changes the lanes covered.
  const betaKey = useMemo(() => [...betaStoreSet(stores)].sort().join(","), [stores]);
  const isHq = baseAccess?.role === "hq_admin";
  // What a loaded report covers: the dates, the stores in view and the stores on the beta.
  const tag = `${range.from}|${range.to}|${scopeKey}|${betaKey}`;

  // Reloads when the dates, the store picked in the panel or the stores on the beta change.
  useEffect(() => {
    if (!isHq || !adminOperator || loadingStores || !rangeOk) return;
    let alive = true;
    setLoading(true);
    loadBetaPerformance({ ...range, access, stores })
      .then((r) => { if (alive) setReport({ ...r, tag }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [isHq, adminOperator, loadingStores, rangeOk, tag]);

  // The last report stays on screen, dimmed, while the next one loads. Once loading has
  // stopped, only a report for these dates and stores is shown, so a load that fails
  // never leaves other dates' figures under these dates.
  const shown = report && (loading || report.tag === tag) ? report : null;

  if (!isHq) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="max-w-sm text-center">
          <Gauge className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">HQ Access Required</h2>
          <p className="mt-1 text-sm text-muted-foreground">Only HQ administrators see how the beta rollout is performing.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Beta Performance</h1>
          <p className="mt-1 text-sm text-muted-foreground">Transaction speed and sales volume on the lanes running the beta register now.</p>
        </div>
        <BetaReportRangeBar range={range} onChange={setRange} />
      </div>

      {!rangeOk ? (
        <div className={NOTE}>Choose a start date on or before the end date.</div>
      ) : !shown ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        </div>
      ) : shown.lanes.length === 0 ? (
        <div className={NOTE}>No lane is running the beta register now. Switch the beta on for a store in Store Directory, then set its lanes in Registers.</div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {shown.truncated && (
            <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <p>These dates cover more than one report can total, so the figures below are incomplete. Shorten the dates or pick a single store in the store switcher.</p>
            </div>
          )}
          <BetaPerformanceTiles report={shown} />
          <div className="grid gap-6 xl:grid-cols-2">
            <BetaSpeedChart days={shown.days} />
            <BetaVolumeChart days={shown.days} />
          </div>
          <BetaPerformanceLanes lanes={shown.lanes} showStore={isChainWide} storeNames={storeNames} />
          <p className="text-xs text-muted-foreground">
            A lane runs the beta now when its store has the beta switched on and its own setting is Optional or Opens by default. The report shows what those lanes rang on each register screen, by the lane's own date. Sales and revenue count completed sales, as on Transactions. Speed counts every sale rung with timing, which lanes began recording when this report was added, so earlier sales are not included. Self-checkout sales, training sales, returns and exchanges are not included.
          </p>
        </div>
      )}
    </div>
  );
}