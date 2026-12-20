import React, { useEffect, useState } from "react";
import { base44 } from "@/api/data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADMIN_ROLE_LABELS } from "@/lib/adminAccess";
import { POS_ROLE_LABELS, canAssignJobCode } from "@/lib/jobCodes";

// Picks the job code a person holds. Only active codes this admin may hire into are
// listed. onPick gets the job code record, or null for "no job code".
export default function JobCodeSelect({ value, onPick, access }) {
  const [codes, setCodes] = useState([]);

  useEffect(() => {
    base44.entities.JobCode.filter({ active: true }, { sort: "code", limit: 500 }).then((page) => setCodes(page.items));
  }, []);

  const options = codes.filter((c) => canAssignJobCode(access, c));
  const picked = options.find((c) => c.code === value);

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-foreground">Job Code</label>
      <Select value={value || "none"} onValueChange={(v) => onPick(v === "none" ? null : options.find((c) => c.code === v))}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">No job code (set roles by hand)</SelectItem>
          {value && !picked && <SelectItem value={value} disabled>{value}</SelectItem>}
          {options.map((c) => (
            <SelectItem key={c.id} value={c.code}>{c.code} · {c.title}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="mt-1 text-xs text-muted-foreground">
        {picked
          ? `Register role ${POS_ROLE_LABELS[picked.pos_role]}, admin access ${ADMIN_ROLE_LABELS[picked.admin_role]}.`
          : value
            ? `Roles were set by job code ${value}.`
            : "A job code sets the register role and admin access for the job."}
      </p>
    </div>
  );
}