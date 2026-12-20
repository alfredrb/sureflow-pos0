import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { storeToday } from "@/lib/storeDate";
import { activity, daysBack, loadBetaReport } from "@/lib/betaReport";
import { betaStoreSet } from "@/lib/betaLane";
import BetaReportRangeBar from "@/components/betareport/BetaReportRangeBar";
import BetaComparisonCard from "@/components/betareport/BetaComparisonCard";
import BetaPaymentMix from "@/components/betareport/BetaPaymentMix";
import BetaLaneTable from "@/components/betareport/BetaLaneTable";

const NOTE = "rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground shadow-sm";

// Sales rung on the beta register screen next to the standard register.
export default function AdminBetaReport() {
  const [range, setRange] = useState({ from: daysBack(30), to: storeToday() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { access, adminOperator, isChainWide, stores } = useStoreScope();
  const scopeKey = access.storeScope === "all" ? "all" : (access.storeScope || []).join(",");
  const rangeOk = !!range.from && !!range.to && range.from <= range.to;
  const storeNames = useMemo(() => Object.fromEntries((stores || []).map((s) => [s.store_number, s.name])), [stores]);
  const betaStores = useMemo(() => betaStoreSet(stores), [stores]);

  // Reloads when the dates change or the store picked in the panel changes.
  useEffect(() => {
    if (!adminOperator || !rangeOk) return;
    let alive = true;
    setLoading(true);
    loadBetaReport({ ...range, access })
      .then((r) => { if (alive) setReport(r); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [adminOperator, range.from, range.to, scopeKey]);

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Beta Register Report</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sales rung on the beta register next to the standard register.</p>
        </div>
        <BetaReportRangeBar range={range} onChange={setRange} />
      </div>

      {!rangeOk ? (
        <div className={NOTE}>Choose a start date on or before the end date.</div>
      ) : !report ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        </div>
      ) : activity(report.totals.standard) + activity(report.totals.beta) === 0 ? (
        <div className={NOTE}>Nothing was rung in these dates.</div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {report.truncated && (
            <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <p>These dates cover more lanes than one report can total, so the figures below are incomplete. Pick a single store in the store switcher for full figures.</p>
            </div>
          )}
          <BetaComparisonCard standard={report.totals.standard} beta={report.totals.beta} />
          <BetaPaymentMix payments={report.payments} standardSales={report.totals.standard.sales} betaSales={report.totals.beta.sales} />
          {report.lanes.length > 0 && <BetaLaneTable lanes={report.lanes} showStore={isChainWide} storeNames={storeNames} betaStores={betaStores} />}
          <p className="text-xs text-muted-foreground">
            Sales and revenue count completed sales, as on Transactions, by the day each was recorded. An exchange also counts as a sale, for the difference paid or given back. Self-checkout and training sales are left out. Sales rung before the beta mark was added count as standard.
          </p>
        </div>
      )}
    </div>
  );
}