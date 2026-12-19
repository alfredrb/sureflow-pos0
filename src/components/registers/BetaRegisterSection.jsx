import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BETA_MODES, betaModeOf } from "@/lib/betaLane";

// Beta register setting on the register dialog: whether this lane may open the beta
// screen, and whether it opens it first.
export default function BetaRegisterSection({ form, setForm }) {
  const mode = betaModeOf(form);
  const current = BETA_MODES.find((m) => m.value === mode);
  return (
    <div className="border-t pt-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Beta Register</h3>
      <div className="p-3 rounded-lg border border-gray-100 bg-gray-50">
        <label className="text-sm font-medium text-gray-700 mb-1 block">Beta register on this lane</label>
        <Select value={mode} onValueChange={(v) => setForm({ ...form, beta_mode: v })} disabled={!!form.feature_self_checkout}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {BETA_MODES.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-gray-400 mt-1">
          {form.feature_self_checkout ? "A self-checkout lane always opens the customer screen." : current?.description}
        </p>
      </div>
    </div>
  );
}