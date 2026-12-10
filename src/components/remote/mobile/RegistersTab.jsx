import React from "react";
import { Bell, BellRing, Monitor } from "lucide-react";
import ActiveAlerts from "@/components/remote/mobile/ActiveAlerts";
import RegisterTile from "@/components/remote/mobile/RegisterTile";
import { cashieredTile, scoTile, plural } from "@/lib/remoteMobile";

function GridHeading({ title, count, children }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
      {children}
      <span className="ml-auto text-xs font-medium tabular-nums text-foreground/70">{count}</span>
    </div>
  );
}

// Alerts and registers view: the blue alert band, then every lane as a tile.
export default function RegistersTab({ groups, alertCount, scoLanes, cashieredRegisters, states, scoPending, registerInfo, onOpen }) {
  const Icon = alertCount > 0 ? BellRing : Bell;
  return (
    <div className="flex flex-1 flex-col bg-brand">
      <div className="px-4 pt-5 pb-6 text-brand-foreground">
        <div className="mb-4 flex items-center justify-between px-1">
          <h2 className="font-heading text-lg font-bold">Active alerts</h2>
          <span className="relative">
            <Icon className="w-6 h-6" />
            {alertCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-card px-1 text-[11px] font-bold text-brand">{alertCount}</span>
            )}
          </span>
        </div>
        <ActiveAlerts groups={groups} />
      </div>

      <div className="flex-1 rounded-t-3xl bg-muted px-4 pt-2.5 pb-8">
        <span className="mx-auto mb-4 block h-1 w-12 rounded-full bg-muted-foreground/40" />

        {scoLanes.length > 0 && (
          <div className="mb-7">
            <GridHeading title="Self-Checkout Lanes" count={plural(scoLanes.length, "lane")}>
              {scoPending.length > 0 && (
                <span className="rounded-full bg-critical px-2 py-0.5 text-[11px] font-bold text-critical-foreground animate-pulse motion-reduce:animate-none">
                  {scoPending.length} need{scoPending.length === 1 ? "s" : ""} help
                </span>
              )}
            </GridHeading>
            <div className="grid grid-cols-2 gap-3">
              {scoLanes.map((lane) => (
                <RegisterTile key={lane.id} name={lane.name} onOpen={() => onOpen(lane)}
                  tile={scoTile(states[lane.register_id], scoPending.find((q) => q.register_id === lane.register_id))} />
              ))}
            </div>
          </div>
        )}

        <GridHeading title="Register Status" count={plural(cashieredRegisters.length, "register")} />
        <div className="grid grid-cols-2 gap-3">
          {cashieredRegisters.map((reg) => (
            <RegisterTile key={reg.id} name={reg.name} tile={cashieredTile(reg, registerInfo(reg))} onOpen={() => onOpen(reg)} />
          ))}
        </div>
        {cashieredRegisters.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            <Monitor className="mx-auto mb-2 h-10 w-10 opacity-30" />
            <p className="text-sm">No cashiered registers configured</p>
          </div>
        )}
      </div>
    </div>
  );
}