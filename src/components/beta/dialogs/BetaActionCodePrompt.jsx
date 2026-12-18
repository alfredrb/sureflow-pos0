import React, { useEffect, useState } from "react";
import BetaNumberPrompt from "@/components/beta/dialogs/BetaNumberPrompt";
import { resolveActionCode, ACTION_LABELS } from "@/lib/actionCodeDispatch";

// Keying an action code by number. What the code does shows before it is run, and it
// runs through the same path as the Action Code key.
export default function BetaActionCodePrompt({ lane }) {
  const [code, setCode] = useState("");
  useEffect(() => { if (lane.actionCodeOpen) setCode(""); }, [lane.actionCodeOpen]);

  const match = code ? resolveActionCode(lane.actionCodes, code, lane.storeId) : null;
  const preview = !code ? null
    : !match || match.status === "inactive" ? { tone: "text-critical", text: "Not supported on this system" }
    : match.status === "placeholder" ? { tone: "text-warning", text: `${match.label}: coming soon` }
    : { tone: "text-success", text: `${match.label}: ${ACTION_LABELS[match.action] || match.action}` };

  return (
    <BetaNumberPrompt
      open={lane.actionCodeOpen}
      onClose={() => lane.setActionCodeOpen(false)}
      title="Action code"
      description="Key in the code, then run it."
      label="Code"
      maxLength={4}
      value={code}
      setValue={setCode}
      hint={preview?.text || "Enter a code"}
      hintTone={preview?.tone}
      submitLabel="Run"
      onSubmit={() => lane.handleActionCode(code)}
    />
  );
}