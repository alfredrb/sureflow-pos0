import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { currentMonth, monthLabel } from "@/lib/productivity";
import { loadAssociateReport, loadPolicy } from "@/lib/associateDiscountReport";
import MonthBar from "@/components/productivity/MonthBar";
import MetricTile from "@/components/metrics/MetricTile";
import AssociatePolicyCard from "@/components/associatediscount/AssociatePolicyCard";
import AssociateUsageTables from "@/components/associatediscount/AssociateUsageTables";
import AssociateUseList from "@/components/associatediscount/AssociateUseList";

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

// HQ's settings for the associate discount, and a month of who used it, who rang it
// and what it cost, for the store in view.
export default function AdminAssociateDiscount() {
  const [month, setMonth] = useState(currentMonth());
  // Not yet read = undefined. Nothing on file, or not readable by this account = null.
  const [policy, setPolicy] = useState(undefined);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { access, adminOperator, isChainWide, stores } = useStoreScope();
  const scopeKey = access.storeScope === "all" ? "all" : (access.storeScope || []).join(",");
  const storeNames = useMemo(() => Object.fromEntries((stores || []).map((s) => [s.store_number, s.name])), [stores]);
  const label = monthLabel(month);
  // What a loaded report covers: the month and the stores in view.
  const tag = `${month}|${scopeKey}`;
  const refreshPolicy = () => loadPolicy().then(setPolicy);

  useEffect(() => { refreshPolicy(); }, []);
  useEffect(() => {
    if (!adminOperator) return;
    let alive = true;
    setLoading(true);
    loadAssociateReport({ month, access })
      .then((r) => { if (alive) setReport({ ...r, tag }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [adminOperator, tag]);

  // The last report stays on screen, dimmed, while the next one loads. Once loading has
  // stopped, only a report for this month and these stores is shown.
  const shown = report && (loading || report.tag === tag) ? report : null;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Associate Discount</h1>
          <p className="mt-1 text-sm text-muted-foreground">The discount associates get on their own shopping: who used it, who rang it and what it cost.</p>
        </div>
        <MonthBar month={month} onChange={setMonth} />
      </div>

      <div className="space-y-6">
        {policy !== undefined && (
          <AssociatePolicyCard policy={policy} canEdit={access.role === "hq_admin"} actor={adminOperator} onSaved={refreshPolicy} />
        )}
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricTile label="Cost of the discount" value={money(shown.totals.net)} sub={`${label}, after returns`} accent />
              <MetricTile label="Sales with the discount" value={shown.totals.sales} sub={label} />
              <MetricTile label="Associates who used it" value={shown.totals.associates} sub={label} />
            </div>
            <AssociateUsageTables report={shown} month={label} cap={isChainWide ? Number(policy?.monthly_cap) || 0 : 0} showStores={isChainWide} storeNames={storeNames} />
          </div>
        )}
        {adminOperator && <AssociateUseList month={month} access={access} tag={tag} showStore={isChainWide} storeNames={storeNames} />}
        <p className="text-xs text-muted-foreground">
          At the register the cashier uses the Associate Discount action code or function key, and the associate keys their own Operator ID and PIN. A cashier cannot ring their own discount. Items still at their shelf price are marked down. Items with a store discount, a price match or a changed price, age-restricted items and items flagged Promotional in Inventory are left out, and gift cards are never discounted. A return or exchange gives the discount on the items that came back to the month of the sale, and a voided sale is not counted. Self-checkout lanes and offline lanes do not give the discount.
        </p>
      </div>
    </div>
  );
}