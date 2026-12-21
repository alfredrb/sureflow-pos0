import React, { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { POS_ROLES, POS_ROLE_LABELS } from "@/lib/training";

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

// Who a course is assigned to: whole POS roles, named associates, or both.
export default function AssigneePicker({ roles, operatorIds, operators, onRolesChange, onOperatorsChange }) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  // Vendors do not sign in to the Training Center, so they are never offered as assignees.
  const shown = operators.filter((o) => o.role !== "vendor" &&
    (!q || (o.full_name || "").toLowerCase().includes(q) || String(o.operator_id).toLowerCase().includes(q)));

  return (
    <div className="space-y-4">
      <div>
        <Label>By POS role</Label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {POS_ROLES.map((r) => {
            const on = roles.includes(r);
            return (
              <button type="button" key={r} aria-pressed={on} onClick={() => onRolesChange(toggle(roles, r))}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition-colors ${on ? "border-brand bg-brand text-brand-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}>
                {POS_ROLE_LABELS[r]}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <Label>Selected associates ({operatorIds.length})</Label>
        <div className="relative mt-1.5">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or Operator ID" className="pl-9" />
        </div>
        <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border">
          {shown.map((o) => (
            <label key={o.id} className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-b-0 hover:bg-muted">
              <Checkbox checked={operatorIds.includes(o.operator_id)}
                onCheckedChange={() => onOperatorsChange(toggle(operatorIds, o.operator_id))} />
              <span className="flex-1">{o.full_name}</span>
              <span className="font-mono text-xs text-muted-foreground">{o.operator_id} · {POS_ROLE_LABELS[o.role] || o.role}</span>
            </label>
          ))}
          {shown.length === 0 && <p className="p-3 text-sm text-muted-foreground">No associates match.</p>}
        </div>
      </div>
    </div>
  );
}