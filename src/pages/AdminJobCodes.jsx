import React, { useEffect, useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import { base44 } from "@/api/data";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { GRANT_FIELDS, applyJobCodeToHolders } from "@/lib/jobCodes";
import { logAuditEvent, diffChanges } from "@/lib/auditLogger";
import JobCodeTable from "@/components/jobcodes/JobCodeTable";
import JobCodeFormDialog from "@/components/jobcodes/JobCodeFormDialog";

const AUDIT_FIELDS = ["code", "title", "department", ...GRANT_FIELDS, "active"];

// Job codes decide what access a hire gets, so only HQ defines them.
export default function AdminJobCodes() {
  const { baseAccess } = useStoreScope();
  const isHq = baseAccess?.role === "hq_admin";
  const [jobCodes, setJobCodes] = useState(null);
  const [dialog, setDialog] = useState({ open: false, editing: null });
  const { toast } = useToast();

  const load = () => base44.entities.JobCode.list({ sort: "code", limit: 500 }).then((page) => setJobCodes(page.items));
  useEffect(() => { if (isHq) load(); }, [isHq]);

  const save = async (form) => {
    const { editing } = dialog;
    const payload = { ...form, code: form.code.trim().toUpperCase(), title: form.title.trim() };
    if (editing) {
      await base44.entities.JobCode.update(editing.id, payload);
      const changes = diffChanges(editing, payload, AUDIT_FIELDS);
      // A change to what the code gives is passed on to everyone holding it.
      const holders = changes.some((c) => GRANT_FIELDS.includes(c.field)) ? await applyJobCodeToHolders(payload) : 0;
      logAuditEvent({
        action: `Updated Job Code ${payload.code}`,
        category: "permissions",
        description: `Job code ${payload.code} (${payload.title}) updated.${holders ? ` ${holders} operator(s) holding it were given the new access.` : ""}`,
        page: "/admin/job-codes", store_id: "", changes,
      });
      toast({ title: "Job code updated", description: holders ? `${holders} operator(s) holding ${payload.code} were updated.` : payload.code });
    } else {
      if (jobCodes.some((j) => j.code === payload.code)) throw new Error(`Job code ${payload.code} already exists.`);
      await base44.entities.JobCode.create(payload);
      logAuditEvent({
        action: `Created Job Code ${payload.code}`,
        category: "permissions",
        description: `Job code ${payload.code} (${payload.title}) created.`,
        page: "/admin/job-codes", store_id: "", changes: diffChanges({}, payload, AUDIT_FIELDS),
      });
      toast({ title: "Job code created", description: payload.code });
    }
    setDialog({ open: false, editing: null });
    await load();
  };

  const remove = async (jobCode) => {
    const holders = await base44.entities.Operator.count({ job_code: jobCode.code });
    if (holders > 0) {
      toast({ title: "Job code is in use", description: `${holders} operator(s) hold ${jobCode.code}. Move them to another job code, or mark this one inactive.`, variant: "destructive" });
      return;
    }
    if (!confirm(`Delete job code ${jobCode.code}?`)) return;
    await base44.entities.JobCode.delete(jobCode.id);
    logAuditEvent({
      action: `Deleted Job Code ${jobCode.code}`,
      category: "permissions",
      description: `Job code ${jobCode.code} (${jobCode.title}) deleted. No operator was holding it.`,
      page: "/admin/job-codes", store_id: "",
    });
    toast({ title: "Job code deleted", description: jobCode.code });
    await load();
  };

  if (!isHq) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="max-w-sm text-center">
          <Briefcase className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">HQ Access Required</h2>
          <p className="mt-1 text-sm text-muted-foreground">Only HQ administrators define job codes and the access they give.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Job Codes</h1>
          <p className="mt-1 text-sm text-muted-foreground">A person hired into a job code gets its register role and admin access.</p>
        </div>
        <Button onClick={() => setDialog({ open: true, editing: null })} className="w-full sm:w-auto"><Plus /> Add Job Code</Button>
      </div>

      {!jobCodes ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        </div>
      ) : (
        <JobCodeTable jobCodes={jobCodes} onEdit={(j) => setDialog({ open: true, editing: j })} onDelete={remove} />
      )}

      <JobCodeFormDialog open={dialog.open} jobCode={dialog.editing} onClose={() => setDialog({ open: false, editing: null })} onSave={save} />
    </div>
  );
}