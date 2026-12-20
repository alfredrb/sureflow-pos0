import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { currentMonth, loadProductivity, monthLabel } from "@/lib/productivity";
import MonthBar from "@/components/productivity/MonthBar";
import ProductivityTiles from "@/components/productivity/ProductivityTiles";
import AssociateTable from "@/components/productivity/AssociateTable";
import StoreProductivityTable from "@/components/productivity/StoreProductivityTable";
import ScoAssistSection from "@/components/productivity/ScoAssistSection";

// A month of lane productivity for the store in view: how fast each associate rings,
// and how self-checkout alerts were handled.
export default function AdminProductivity() {
  const [month, setMonth] = useState(currentMonth());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { access, adminOperator, isChainWide, stores } = useStoreScope();
  const scopeKey = access.storeScope === "all" ? "all" : (access.storeScope || []).join(",");
  const storeNames = useMemo(() => Object.fromEntries((stores || []).map((s) => [s.store_number, s.name])), [stores]);
  const label = monthLabel(month);
  // What a loaded report covers: the month and the stores in view.
  const tag = `${month}|${scopeKey}`;

  // Reloads when the month changes or the store picked in the panel changes.
  useEffect(() => {
    if (!adminOperator) return;
    let alive = true;
    setLoading(true);
    loadProductivity({ month, access })
      .then((r) => { if (alive) setReport({ ...r, tag }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [adminOperator, tag]);

  // The last report stays on screen, dimmed, while the next one loads. Once loading has
  // stopped, only a report for this month and these stores is shown, so a load that
  // fails never leaves another month's figures under this month's name.
  const shown = report && (loading || report.tag === tag) ? report : null;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Associate Productivity</h1>
          <p className="mt-1 text-sm text-muted-foreground">How fast each associate rings, month by month, and how self-checkout alerts were handled.</p>
        </div>
        <MonthBar month={month} onChange={setMonth} />
      </div>

      {!shown ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        </div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {shown.truncated && (
            <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <p>This month covers more associates than one report can total, so the figures below are incomplete. Pick a single store in the store switcher for full figures.</p>
            </div>
          )}
          <ProductivityTiles overall={shown.overall} associates={shown.associates.length} month={label} />
          <AssociateTable associates={shown.associates} showStore={isChainWide} storeNames={storeNames} month={label} />
          {isChainWide && shown.stores.length > 1 && <StoreProductivityTable stores={shown.stores} storeNames={storeNames} />}
          <ScoAssistSection alerts={shown.alerts} month={label} />
          <p className="text-xs text-muted-foreground">
            Covers sales rung on the standard and beta registers that carry timing. Lanes began recording it when this report was added, so earlier sales are not counted. A scan is one unit rung, so an item keyed with a quantity of 3 counts as 3 scans. Time on the register runs from an associate opening the register screen to their last sale. Self-checkout sales, training sales, returns and exchanges are not counted.
          </p>
        </div>
      )}
    </div>
  );
}