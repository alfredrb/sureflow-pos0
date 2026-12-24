import React from "react";
import { AlertTriangle, Megaphone } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";

const BOX = { critical: "border-critical/50", warning: "border-warning/60", info: "border-border" };
const ICON = { critical: "text-critical", warning: "text-warning", info: "text-brand" };

// Store announcements in the beta look.
export default function BetaNewsPrompt({ open, onClose, announcements }) {
  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      wide
      mark={<BetaDialogMark icon={Megaphone} />}
      title="Store news"
      description={announcements.length === 0 ? "There are no announcements right now." : undefined}
      footer={<BetaDialogButton tone="primary" onClick={onClose}>Close</BetaDialogButton>}
    >
      {announcements.length > 0 && (
        <div className="mt-5 space-y-3">
          {announcements.map(a => (
            <div key={a.id} className={`rounded-lg border p-4 ${BOX[a.severity] || BOX.info}`}>
              <p className="flex items-center gap-2 text-base font-semibold text-foreground">
                <AlertTriangle className={`h-5 w-5 flex-shrink-0 ${ICON[a.severity] || ICON.info}`} /> {a.title}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-base text-muted-foreground">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </BetaDialog>
  );
}