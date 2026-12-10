import React from "react";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import LiveAge from "@/components/remote/mobile/LiveAge";
import { TONE } from "@/lib/remoteMobile";

const ACTION = {
  primary: "bg-brand text-brand-foreground",
  danger: "border border-destructive/30 text-destructive",
  plain: "border border-border text-foreground",
};

// One alert on the phone: where it is, what it is, how long it has waited, and the
// same actions the desktop banner offers.
export default function AlertCard({ alert, tone }) {
  const t = TONE[tone];
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}
      className={`bg-card text-card-foreground rounded-xl border-l-4 ${t.bar} p-4 shadow-sm`}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-heading font-bold text-base leading-tight min-w-0 break-words">{alert.title}</p>
        {alert.tag && <span className={`text-[11px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${t.solid}`}>{alert.tag}</span>}
      </div>
      <ul className="mt-2.5 space-y-1.5">
        {alert.lines.map((line, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
            <line.icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span className="min-w-0 break-words">{line.text}</span>
          </li>
        ))}
        {alert.since && (
          <li className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 flex-shrink-0" />
            <LiveAge since={alert.since} />
          </li>
        )}
      </ul>
      {alert.actions?.length > 0 && (
        <div className="mt-3.5 flex gap-2">
          {alert.actions.map((a) => (
            <button key={a.label} type="button" onClick={a.onClick}
              className={`flex-1 h-11 rounded-full text-sm font-bold transition-transform active:scale-[0.97] ${a.primary ? ACTION.primary : a.danger ? ACTION.danger : ACTION.plain}`}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}