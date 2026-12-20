import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";

// HQ's rollout switch on a store's row: whether that store's lanes may open the beta
// register at all. Saved as soon as it is flipped.
export default function StoreBetaSwitch({ store, onChange }) {
  const [saving, setSaving] = useState(false);
  const on = store.beta_enabled === true;

  const flip = async (next) => {
    setSaving(true);
    try { await onChange(store, next); } finally { setSaving(false); }
  };

  return (
    <div className="flex items-center gap-2">
      <Switch checked={on} disabled={saving} onCheckedChange={flip} aria-label={`Beta register at store ${store.store_number}`} />
      <span className={`text-xs ${on ? "font-medium text-success" : "text-muted-foreground"}`}>
        {saving ? "Saving" : on ? "On" : "Off"}
      </span>
    </div>
  );
}