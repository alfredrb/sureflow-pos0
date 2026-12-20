import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADMIN_ROLE_LABELS } from "@/lib/adminAccess";
import { POS_ROLE_LABELS, JOB_ADMIN_ROLES } from "@/lib/jobCodes";

const EMPTY = { code: "", title: "", department: "", pos_role: "cashier", admin_role: "none", pos_access: true, active: true };
const LABEL = "mb-1 block text-sm font-medium text-foreground";
const ROW = "flex items-center justify-between rounded-lg border border-border p-3";

// Creating and editing a job code. The code is locked once it exists, because operators
// and employees carry it.
export default function JobCodeFormDialog({ open, jobCode, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(jobCode ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, jobCode[k] ?? EMPTY[k]])) : EMPTY);
  }, [open, jobCode?.id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.code.trim() || !form.title.trim()) { setError("A code and a title are both required."); return; }
    setSaving(true);
    try {
      await onSave(form);
    } catch (e) {
      setError(e?.message || "The job code could not be saved.");
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{jobCode ? `Edit Job Code ${jobCode.code}` : "New Job Code"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Job Code</label>
              <Input value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} disabled={!!jobCode} placeholder="FE-CASH" className="font-mono" />
            </div>
            <div>
              <label className={LABEL}>Title</label>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Front End Cashier" />
            </div>
          </div>
          <div>
            <label className={LABEL}>Department</label>
            <Input value={form.department} onChange={(e) => set("department", e.target.value)} placeholder="Front End" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>POS Role</label>
              <Select value={form.pos_role} onValueChange={(v) => setForm((f) => ({ ...f, pos_role: v, pos_access: v !== "loss_prevention" }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(POS_ROLE_LABELS).map((k) => <SelectItem key={k} value={k}>{POS_ROLE_LABELS[k]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className={LABEL}>Admin Role</label>
              <Select value={form.admin_role} onValueChange={(v) => set("admin_role", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {JOB_ADMIN_ROLES.map((k) => <SelectItem key={k} value={k}>{ADMIN_ROLE_LABELS[k]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.admin_role === "hq_admin" && (
            <p className="text-xs text-muted-foreground">HQ Admin reaches every store. Only HQ can hire into this job code.</p>
          )}
          <div className={ROW}>
            <div>
              <p className="text-sm font-medium text-foreground">POS Access</p>
              <p className="text-xs text-muted-foreground">Holders can log into the POS and approve overrides.</p>
            </div>
            <Switch checked={form.pos_access} onCheckedChange={(v) => set("pos_access", v)} />
          </div>
          {!form.pos_access && form.admin_role !== "none" && (
            <p className="text-xs text-warning">Admin panel sign-in also needs POS access, so holders of this job code would be refused there too.</p>
          )}
          <div className={ROW}>
            <div>
              <p className="text-sm font-medium text-foreground">Active</p>
              <p className="text-xs text-muted-foreground">Only active job codes are offered when hiring. Holders keep an inactive code.</p>
            </div>
            <Switch checked={form.active} onCheckedChange={(v) => set("active", v)} />
          </div>
          {jobCode && (
            <p className="text-xs text-muted-foreground">Changing the POS role, admin role or POS access updates every operator holding this job code.</p>
          )}
          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} className="flex-1" disabled={saving}>Cancel</Button>
            <Button onClick={submit} className="flex-1 bg-brand text-brand-foreground hover:bg-brand/90" disabled={saving}>{saving ? "Saving..." : jobCode ? "Update Job Code" : "Create Job Code"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}