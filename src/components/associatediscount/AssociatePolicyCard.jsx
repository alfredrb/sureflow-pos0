import React, { useEffect, useState } from "react";
import { base44 } from "@/api/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { logAuditEvent, diffChanges } from "@/lib/auditLogger";
import { DEFAULT_POLICY } from "@/lib/associateDiscountReport";

const FIELDS = ["enabled", "rate", "monthly_cap", "waiting_days"];
const NUMBERS = [
  { key: "rate", label: "Discount (%)", hint: "Taken off each qualifying item, for every associate." },
  { key: "monthly_cap", label: "Monthly limit ($)", hint: "The most one associate can save in a month. 0 = no limit." },
  { key: "waiting_days", label: "Waiting period (days)", hint: "Days after hire before it starts. 0 = none. While set, an associate with no hire date on file is refused." },
];
const limitText = (p) => (Number(p.monthly_cap) > 0 ? `$${Number(p.monthly_cap).toFixed(2)}` : "none");
const waitText = (p) => (Number(p.waiting_days) > 0 ? `${p.waiting_days} day(s)` : "none");

// HQ's settings for the associate discount. Everyone else sees what they are set to.
export default function AssociatePolicyCard({ policy, canEdit, actor, onSaved }) {
  const [form, setForm] = useState(DEFAULT_POLICY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();
  useEffect(() => { setForm({ ...DEFAULT_POLICY, ...(policy || {}) }); }, [policy]);

  const save = async () => {
    const next = {
      enabled: !!form.enabled, rate: Number(form.rate),
      monthly_cap: Number(form.monthly_cap) || 0, waiting_days: Math.round(Number(form.waiting_days) || 0),
    };
    if (!(next.rate >= 1 && next.rate <= 99)) { setError("Enter a discount between 1 and 99 percent."); return; }
    if (next.monthly_cap < 0 || next.waiting_days < 0) { setError("The monthly limit and the waiting period cannot be below 0."); return; }
    setError(""); setSaving(true);
    try {
      const data = { ...next, updated_by_name: actor?.full_name || "" };
      if (policy) await base44.entities.AssociateDiscountPolicy.update(policy.id, data);
      else await base44.entities.AssociateDiscountPolicy.create(data);
      await logAuditEvent({
        action: policy ? "Updated Associate Discount" : "Set Up Associate Discount",
        category: "configuration", page: "/admin/associate-discount", store_id: "",
        description: `Associate discount switched ${next.enabled ? "on" : "off"}: ${next.rate}% off qualifying items, monthly limit ${limitText(next)}, waiting period ${waitText(next)}.`,
        changes: diffChanges(policy || {}, next, FIELDS),
      });
      toast({ title: "Associate discount saved", description: next.enabled ? "Lanes give it from the next associate check." : "It is switched off on every lane." });
      await onSaved();
    } catch {
      setError("The settings could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) return policy ? (
    <p className="rounded-2xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground shadow-sm">
      <span className="font-semibold text-foreground">{policy.enabled ? "Switched on" : "Switched off"}.</span>
      {` ${policy.rate}% off qualifying items, monthly limit ${limitText(policy)}, waiting period ${waitText(policy)}. Set by HQ.`}
    </p>
  ) : null;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-foreground">Settings</p>
          <p className="mt-0.5 text-xs text-muted-foreground">For every store. A sale already in progress keeps the rate it was given.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          {form.enabled ? "On" : "Off"}
          <Switch checked={!!form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
        </label>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {NUMBERS.map((f) => (
          <div key={f.key}>
            <Label htmlFor={`associate-${f.key}`}>{f.label}</Label>
            <Input id={`associate-${f.key}`} type="number" min="0" className="mt-1.5" value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            <p className="mt-1 text-xs text-muted-foreground">{f.hint}</p>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={saving} onClick={save} className="bg-brand text-brand-foreground hover:bg-brand/90">{saving ? "Saving..." : "Save settings"}</Button>
        {policy?.updated_by_name && <p className="text-xs text-muted-foreground">Last saved by {policy.updated_by_name}</p>}
      </div>
    </div>
  );
}