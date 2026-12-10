import React from "react";
import { UserX } from "lucide-react";
import { initials } from "@/lib/remoteMobile";

const DOT = { online: "bg-success", maintenance: "bg-warning" };

// One person (or one empty register) in the staffing lists. Tapping the row opens
// the register; the trailing link is the register's own Logout control.
export default function AssociateRow({ reg, op, detail, onOpen, onLogout }) {
  return (
    <li className="flex items-center gap-3 border-b border-border px-5 py-3.5 last:border-b-0">
      <button type="button" onClick={() => onOpen(reg)} className="flex min-w-0 flex-1 items-center gap-3.5 text-left">
        <span className="relative flex-shrink-0">
          <span className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold ${op ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"}`}>
            {op ? initials(op.full_name) : <UserX className="w-4 h-4" />}
          </span>
          <span className={`absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-card ${DOT[reg.status] || "bg-muted-foreground/40"}`} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-heading text-[15px] font-bold text-foreground">{op ? op.full_name : reg.name}</span>
          <span className="block truncate text-sm text-muted-foreground">{detail}</span>
        </span>
      </button>
      {op && (
        <button type="button" onClick={() => onLogout(reg)}
          className={`flex h-11 flex-shrink-0 items-center px-1 text-sm font-medium underline underline-offset-4 ${reg.remote_logout_requested ? "text-destructive" : "text-foreground"}`}>
          {reg.remote_logout_requested ? "Force Logout" : "Logout"}
        </button>
      )}
    </li>
  );
}