import React from "react";
import RemoteOverrideWaitLine from "@/components/pos/RemoteOverrideWaitLine";
import { errorGuidance } from "@/lib/posErrorGuidance";

const Line = ({ tone, title, detail, next }) => (
  <div className={`flex-shrink-0 px-5 py-2 ${tone}`}>
    {title && <p className="text-sm font-bold uppercase tracking-wide">{title}</p>}
    {detail && <p className="text-xs opacity-90">{detail}</p>}
    {next && <p className="text-xs font-semibold">Next: {next}</p>}
  </div>
);

// Operator prompt line along the foot of the beta register: the drawer hold, a
// remote approval in progress, the code being keyed, the latest message, printer state.
export default function BetaStatusLine({ drawerOpen, remotePending, onCancelRemotePending, buffer, entryHint, message, printerAlert }) {
  if (drawerOpen) {
    return <Line tone="animate-pulse bg-critical text-critical-foreground" title="Close cash drawer" detail="The next sale is held until the drawer is closed." />;
  }
  if (remotePending) return <RemoteOverrideWaitLine remotePending={remotePending} onCancel={onCancelRemotePending} />;
  if (buffer) return <Line tone="bg-brand font-mono text-brand-foreground" title={buffer} detail={entryHint} />;
  if (message) {
    const bad = message.variant === "destructive";
    return (
      <Line
        tone={bad ? "bg-critical text-critical-foreground" : "bg-foreground text-background"}
        title={message.title}
        detail={message.description}
        next={errorGuidance(message)}
      />
    );
  }
  if (printerAlert) {
    const red = printerAlert.level === "red";
    return <Line tone={red ? "bg-critical text-critical-foreground" : "bg-warning text-warning-foreground"} title={printerAlert.text} detail={printerAlert.detail} />;
  }
  return null;
}