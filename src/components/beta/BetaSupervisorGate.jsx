import React, { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import POSCredentialPinpad from "@/components/pos/POSCredentialPinpad";
import { verifyOperatorCredentials, SUPERVISOR_ROLES } from "@/lib/operatorAuth";
import { recordSignOnOverride } from "@/lib/betaSignOn";

// CSM / Manager decision at beta sign-in: an overdue lunch, or an operator who is
// still signed on at another register. Same rule and same log as the standard sign-on.
export default function BetaSupervisorGate({ gate, onApproved, onCancel }) {
  const [id, setId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!gate) return null;

  const conflict = gate.status === "conflict";
  const name = gate.operator.full_name;

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await verifyOperatorCredentials(id, pin, { roles: SUPERVISOR_ROLES });
      if (!res.ok) { setError(res.error); setBusy(false); return; }
      await recordSignOnOverride(gate, res.operator);
      setId(""); setPin(""); setBusy(false);
      onApproved(gate.operator);
    } catch {
      setError("Override failed. Try again.");
      setBusy(false);
    }
  };

  const cancel = () => { setId(""); setPin(""); setError(""); onCancel(); };

  return (
    <Dialog open onOpenChange={v => !v && cancel()}>
      <DialogContent className="dark max-w-xs bg-background text-foreground">
        <DialogTitle className="text-base">{conflict ? "Already signed on" : "Lunch break overdue"}</DialogTitle>
        <DialogDescription>
          {conflict
            ? `${name} is signed on at register ${gate.otherRegister}. A CSM or Manager must authorize signing on here.`
            : `${name} has passed the scheduled lunch time of ${gate.shift.lunch_start}. A CSM or Manager must authorize continuing to work.`}
        </DialogDescription>
        <POSCredentialPinpad
          active
          accent={conflict ? "amber" : "orange"}
          operatorId={id}
          setOperatorId={setId}
          pin={pin}
          setPin={setPin}
          onSubmit={submit}
          loading={busy}
          error={error}
        />
      </DialogContent>
    </Dialog>
  );
}