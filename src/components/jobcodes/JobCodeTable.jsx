import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import MetricTable from "@/components/metrics/MetricTable";
import { ADMIN_ROLE_LABELS } from "@/lib/adminAccess";
import { POS_ROLE_LABELS } from "@/lib/jobCodes";

// Every job code with the access it gives.
export default function JobCodeTable({ jobCodes, onEdit, onDelete }) {
  const columns = [
    { key: "code", label: "Job code", align: "left", strong: true, cell: (j) => <span className="font-mono">{j.code}</span> },
    { key: "title", label: "Title", align: "left", cell: (j) => j.title },
    { key: "department", label: "Department", align: "left", cell: (j) => j.department || "—" },
    { key: "pos", label: "Register role", align: "left", cell: (j) => POS_ROLE_LABELS[j.pos_role] || j.pos_role },
    { key: "admin", label: "Admin access", align: "left", cell: (j) => ADMIN_ROLE_LABELS[j.admin_role] || j.admin_role },
    { key: "signon", label: "Register sign-on", align: "left", cell: (j) => (j.pos_access === false ? "No" : "Yes") },
    { key: "status", label: "Status", align: "left", cell: (j) => (j.active === false ? "Inactive" : "Active") },
    {
      key: "actions", label: "", cell: (j) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" aria-label={`Edit ${j.code}`} onClick={() => onEdit(j)}><Pencil /></Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${j.code}`} onClick={() => onDelete(j)}><Trash2 /></Button>
        </div>
      ),
    },
  ];

  return (
    <MetricTable
      title="Job codes"
      caption="The register role and admin access each job gives the person hired into it."
      columns={columns}
      rows={jobCodes}
      rowKey={(j) => j.id}
      empty="No job codes yet. Add the first one to start hiring by job code."
    />
  );
}