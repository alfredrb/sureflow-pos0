import React from "react";
import { Barcode, RefreshCw, GraduationCap, LifeBuoy, Siren, Activity, StickyNote, BookOpen, MessageSquare, Power, Wrench, LogOut } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import BetaVersionLine from "@/components/beta/BetaVersionLine";

const Item = ({ icon: Icon, label, onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex h-12 w-full items-center gap-3 rounded-md px-3 text-left text-base text-foreground hover:bg-muted active:bg-accent disabled:pointer-events-none disabled:text-muted-foreground"
  >
    <Icon className="h-5 w-5 flex-shrink-0" /> {label}
  </button>
);

// The beta register's side menu: the lane tools and help the standard register keeps
// under Help, and sign out.
export default function BetaMenu({ lane, onOpenPanel }) {
  const close = () => lane.setMenuOpen(false);
  const run = (fn) => () => { close(); fn(); };
  const panel = (name) => run(() => onOpenPanel(name));
  const tech = lane.operator?.role === "technician";
  const trainingLocked = lane.trainingLocked || lane.diagnosticsMode;
  const firstName = (lane.operator?.full_name || "").split(" ")[0].toUpperCase();

  return (
    <Sheet open={lane.menuOpen} onOpenChange={v => !v && close()}>
      <SheetContent side="left" aria-describedby={undefined} className="flex w-80 flex-col gap-0 p-0">
        <SheetTitle className="border-b border-border px-5 py-5 text-xl font-medium">Hi {firstName}!</SheetTitle>
        <div className="flex-1 overflow-y-auto p-3">
          <p className="px-3 pb-2 pt-1 text-base font-semibold text-foreground">Checkout</p>
          <Item icon={Barcode} label="Generate barcode" onClick={run(lane.generateScoBadge)} />
          <Item icon={RefreshCw} label="Refresh" onClick={() => window.location.reload()} />
          <Item
            icon={GraduationCap}
            disabled={trainingLocked}
            label={trainingLocked ? "Training mode (locked)" : lane.trainingMode ? "Exit training mode" : "Enable training mode"}
            onClick={lane.toggleTraining}
          />
          <Item icon={LifeBuoy} label="Request CSM" onClick={lane.requestCSM} />
          <Item
            icon={Siren}
            disabled={lane.robberyLoading || tech}
            label={tech ? "Report robbery (locked)" : lane.robberyLoading ? "Calculating..." : "Report robbery"}
            onClick={lane.calculateStolenAmount}
          />
          <Item icon={Activity} label="Lane status" onClick={panel("status")} />
          <Item icon={StickyNote} label="Handoff notes" onClick={panel("handoff")} />
          <Item icon={BookOpen} label="Training guide" onClick={panel("guide")} />
          <Item icon={MessageSquare} label="Give feedback" onClick={panel("feedback")} />
          <Item icon={Power} label="Reboot lane" onClick={panel("reboot")} />
          {lane.diagnosticsMode && <Item icon={Wrench} label="Exit diagnostics" onClick={run(lane.exitDiagnostics)} />}
        </div>
        <div className="border-t border-border p-3">
          <BetaVersionLine diagnosticsMode={lane.diagnosticsMode} onTap={panel("version")} onHold={run(lane.requestDiagnostics)} />
          <Item icon={LogOut} label="Sign out" onClick={run(lane.logout)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}