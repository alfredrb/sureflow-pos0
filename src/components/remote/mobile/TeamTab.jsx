import React from "react";
import { ChevronRight, MonitorSmartphone } from "lucide-react";
import StaffingSummaryCard from "@/components/remote/mobile/StaffingSummaryCard";
import AssociateRow from "@/components/remote/mobile/AssociateRow";
import { plural, roleLabel } from "@/lib/remoteMobile";

function Section({ title, hint, children }) {
  return (
    <section className="mt-2 bg-card">
      <div className="px-5 pt-4 pb-1">
        <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      <ul>{children}</ul>
    </section>
  );
}

const laneList = (lanes) => (lanes.length ? `Lanes: ${lanes.map((l) => l.name).join(", ")}` : "No self-checkout lanes assigned");

// Staffing view: coverage cards, then who is signed on where.
export default function TeamTab({ staffing: s, onOpen, onLogout, onViewRegisters }) {
  const showSco = s.lanesTotal > 0;
  const uncovered = s.lanesTotal - s.lanesCovered;
  const onlineEmpty = [...s.unstaffed, ...s.hosts.filter((h) => !h.op)].filter((r) => r.reg.status === "online").length;
  const rowProps = { onOpen, onLogout };

  return (
    <div className="pb-6">
      <div className="space-y-3 px-4 py-4">
        {showSco && (
          <StaffingSummaryCard title="Self-Checkout Lanes" tone={uncovered === 0 ? "ok" : "critical"}
            note={uncovered === 0 ? "Every lane has an attendant signed on" : `${plural(uncovered, "lane")} with no attendant signed on`}
            stats={[
              { label: "Attendants signed on", value: s.hostsOn, of: s.hosts.length },
              { label: "Lanes covered", value: s.lanesCovered, of: s.lanesTotal },
            ]} />
        )}
        <StaffingSummaryCard title="Cashiered Registers" tone={s.online > 0 && onlineEmpty === 0 ? "ok" : "idle"}
          note={s.online === 0 ? "No registers online" : onlineEmpty === 0 ? "Every online register has an operator" : `${plural(onlineEmpty, "online register")} not logged in`}
          stats={[
            { label: "Operators logged in", value: s.staffed, of: s.total },
            { label: "Registers online", value: s.online, of: s.total },
          ]} />
      </div>

      {s.hosts.length > 0 && (
        <Section title="Self-checkout attendants">
          {s.hosts.map((r) => (
            <AssociateRow key={r.reg.id} reg={r.reg} op={r.op} {...rowProps}
              detail={r.op ? `${r.reg.name} · ${laneList(r.lanes)}` : `Not Logged In · ${laneList(r.lanes)}`} />
          ))}
        </Section>
      )}

      <Section title="Logged in operators">
        {s.cashiers.map((r) => (
          <AssociateRow key={r.reg.id} reg={r.reg} op={r.op} {...rowProps} detail={`${r.reg.name} · ${roleLabel(r.op.role)}`} />
        ))}
        {s.cashiers.length === 0 && <li className="px-5 py-4 text-sm text-muted-foreground">No operators logged in</li>}
      </Section>

      {s.unstaffed.length > 0 && (
        <Section title="Not logged in" hint="Registers with no operator signed on.">
          {s.unstaffed.map((r) => (
            <AssociateRow key={r.reg.id} reg={r.reg} {...rowProps} detail={<span className="capitalize">{r.reg.status}</span>} />
          ))}
        </Section>
      )}

      <button type="button" onClick={onViewRegisters}
        className="mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-4 overflow-hidden rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-transform active:scale-[0.99]">
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-lg font-bold text-foreground">Team registers</span>
          <span className="mt-1 block text-sm text-muted-foreground">See all registers and alerts and help support your team.</span>
          <span className="mt-2 flex items-center gap-0.5 text-sm font-medium text-foreground underline underline-offset-4">View all registers <ChevronRight className="w-4 h-4" /></span>
        </span>
        <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
          <MonitorSmartphone className="w-7 h-7" />
        </span>
      </button>
    </div>
  );
}