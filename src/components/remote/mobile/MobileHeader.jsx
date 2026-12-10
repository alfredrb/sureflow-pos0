import React from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { plural } from "@/lib/remoteMobile";

const TABS = [{ key: "team", label: "Team" }, { key: "registers", label: "Registers" }];

// Top band of the phone view: the page title, the Live and Refresh controls, and the
// switch between the staffing view and the alerts and registers view.
export default function MobileHeader({ tab, onTab, autoRefresh, onToggleAutoRefresh, onRefresh, lastRefresh, pendingCount, alertCount }) {
  return (
    <header className="bg-card px-5 pt-5 pb-4 border-b border-border">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-[22px] font-bold leading-tight tracking-tight text-foreground">Remote Workstation</h1>
          <p className="mt-1 text-sm leading-snug text-muted-foreground">Monitor registers and approve remote override requests</p>
        </div>
        <button type="button" onClick={onRefresh} aria-label="Refresh"
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-border text-foreground transition-transform active:scale-95">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onToggleAutoRefresh}
          className={`flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors ${autoRefresh ? "border-success/30 bg-success/10 text-success" : "border-border text-muted-foreground"}`}>
          <span className={`h-2 w-2 rounded-full ${autoRefresh ? "bg-success animate-pulse motion-reduce:animate-none" : "bg-muted-foreground/50"}`} />
          {autoRefresh ? "Live" : "Paused"}
        </button>
        <span className="text-xs tabular-nums text-muted-foreground">
          {lastRefresh.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
        {pendingCount > 0 && (
          <span className="ml-auto flex h-8 items-center gap-1.5 rounded-full bg-warning/10 px-3 text-xs font-bold text-warning animate-pulse motion-reduce:animate-none">
            <ShieldAlert className="w-3.5 h-3.5" /> {plural(pendingCount, "pending override")}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 rounded-full bg-muted p-1">
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => onTab(t.key)} aria-pressed={tab === t.key}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-all duration-200 ${tab === t.key ? "bg-brand text-brand-foreground shadow-sm" : "text-muted-foreground"}`}>
            {t.label}
            {t.key === "registers" && alertCount > 0 && (
              <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] ${tab === t.key ? "bg-card text-brand" : "bg-critical text-critical-foreground"}`}>{alertCount}</span>
            )}
          </button>
        ))}
      </div>
    </header>
  );
}