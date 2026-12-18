import React, { useState } from "react";
import BetaCredentialPrompt from "@/components/beta/dialogs/BetaCredentialPrompt";
import useLastValue from "@/hooks/useLastValue";
import { verifyOperatorCredentials, SUPERVISOR_ROLES } from "@/lib/operatorAuth";
import { recordSignOnOverride } from "@/lib/betaSignOn";

// CSM / Manager decision at beta sign-in: an overdue lunch, or an operator who is
// still signed on at another register. Same rule and same log as the standard sign-on.
export default function BetaSupervisorGate({ gate, onApproved, onCancel }) {
  const [id, setId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const shown = useLastValue(gate);
  if (!shown) return null;

  const conflict = shown.status === "conflict";
  const name = shown.operator.full_name;

  const submit = async () => {
    setError("");
    try {
      const res = await verifyOperatorCredentials(id, pin, { roles: SUPERVISOR_ROLES });
      if (!res.ok) { setError(res.error); return; }
      await recordSignOnOverride(gate, res.operator);
      setId(""); setPin("");
      onApproved(gate.operator);
    } catch {
      setError("Override failed. Try again.");
    }
  };

  const cancel = () => { setId(""); setPin(""); setError(""); onCancel(); };

  return (
    <BetaCredentialPrompt
      open={!!gate}
      onClose={cancel}
      title={conflict ? "Already signed on" : "Lunch break overdue"}
      description={conflict
        ? `${name} is signed on at register ${shown.otherRegister}. A CSM or Manager must approve signing on here.`
        : `${name} has passed the scheduled lunch time of ${shown.shift.lunch_start}. A CSM or Manager must approve continuing to work.`}
      idLabel="Supervisor ID"
      operatorId={id}
      setOperatorId={setId}
      pin={pin}
      setPin={setPin}
      error={error}
      onSubmit={submit}
    />
  );
}