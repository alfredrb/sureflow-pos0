import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BETA_MODES, betaModeOf } from "@/lib/betaLane";
import HqLockBadge from "@/components/settings/HqLockBadge";

// Beta register setting on the register dialog: whether this lane may open the beta
// screen, and whether it opens it first. It only applies once HQ has switched the beta
// on for the lane's store (storeOn); until then the dialog says so.
export default function BetaRegisterSection({ form, setForm, storeOn }) {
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
        {!storeOn && !form.feature_self_checkout && (
          <div className="mt-3 flex items-start gap-2 border-t border-gray-200 pt-3">
            <HqLockBadge className="flex-shrink-0" />
            <p className="text-xs text-gray-500">
              {form.store_id
                ? `The beta is not switched on for store ${form.store_id}, so this lane stays on the standard register. The setting above applies once HQ switches it on in Stores.`
                : "This lane is not assigned to a store, so it stays on the standard register. HQ switches the beta on store by store."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}