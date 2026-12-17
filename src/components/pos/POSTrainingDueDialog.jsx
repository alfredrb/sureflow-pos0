import React, { useState } from "react";
import { GraduationCap, Loader2 } from "lucide-react";
import POSCredentialPinpad from "@/components/pos/POSCredentialPinpad";
import TrainingDueTable from "@/components/pos/TrainingDueTable";
import { decideOverdueTraining, isOverdue } from "@/lib/training";

const DECISIONS = [
  { value: "allowed", label: "Allow to continue", hint: "Open the register now. The training stays due." },
  { value: "required", label: "Require training first", hint: "Send the associate to the training area." },
];

// Shown at register sign-on when the operator has training waiting. Nothing overdue:
// a reminder with OK. Anything overdue: a CSM or Manager decides, with their own
// Operator ID and PIN, whether the associate may open the register.
export default function POSTrainingDueDialog({ operator, courses, registerId, onContinue, onTraining, onCancel }) {
  const [decision, setDecision] = useState("");
  const [supId, setSupId] = useState("");
  const [supPin, setSupPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const overdue = courses.some((c) => isOverdue(c.due_date));
  const chosen = DECISIONS.find((d) => d.value === decision);

  const proceed = async () => { setLoading(true); await onContinue(); };

  const submit = async () => {
    if (loading) return;
    setError(""); setLoading(true);
    try {
      const res = await decideOverdueTraining({
        operatorId: operator.operator_id, supervisorId: supId, supervisorPin: supPin, decision, registerId,
      });
      if (res.ok && decision === "allowed") { await onContinue(); return; }
      if (res.ok) { onTraining(); return; }
      setError(res.error || "The decision was not recorded. Try again.");
      setSupPin("");
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setLoading(false);
  };

  const resetDecision = () => { setDecision(""); setSupId(""); setSupPin(""); setError(""); };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 md:items-center">
      <div className="flex w-full max-w-3xl flex-col items-center gap-4 md:flex-row md:items-start md:justify-center">
        <div className="w-full max-w-lg rounded-lg border-4 border-success bg-background p-5 font-body text-foreground shadow-2xl">
          <h2 className="flex items-center gap-2 font-heading text-xl font-semibold">
            <GraduationCap className="h-5 w-5 text-brand" /> Training Due
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{operator.full_name}</p>
          <TrainingDueTable courses={courses} />
          <p className="mt-3 text-sm">Complete the courses listed above in the Training Center.</p>
          {overdue ? (
            <p className="mt-2 text-sm font-semibold text-critical">
              Training is overdue. A CSM or Manager must decide whether you may open the register.
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              When you are not assisting customers, sign in to the Training Center to finish them.
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button onClick={onCancel} disabled={loading} className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted">
              Cancel sign-on
            </button>
            <button onClick={onTraining} disabled={loading} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
              Go to training
            </button>
            {!overdue && (
              <button onClick={proceed} disabled={loading} className="flex items-center gap-2 rounded-full bg-brand px-6 py-2 text-sm font-bold text-brand-foreground hover:bg-brand/90 disabled:opacity-60">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} OK
              </button>
            )}
          </div>
        </div>

        {overdue && (
          <div className="w-full max-w-lg flex-shrink-0 space-y-3 rounded-2xl border border-amber-500/30 bg-[#111638] p-5 md:w-72">
            <h3 className="text-sm font-semibold text-white">Supervisor Decision</h3>
            {!chosen ? (
              <>
                <p className="text-xs leading-relaxed text-blue-300/70">
                  CSM or Manager: choose what happens, then enter your Operator ID and PIN.
                </p>
                {DECISIONS.map((d) => (
                  <button key={d.value} onClick={() => setDecision(d.value)}
                    className="w-full rounded-xl border border-blue-500/10 bg-[#1a1f4a] p-3 text-left transition-colors hover:bg-[#222866]">
                    <p className="text-sm font-semibold text-white">{d.label}</p>
                    <p className="mt-0.5 text-xs text-blue-300/60">{d.hint}</p>
                  </button>
                ))}
              </>
            ) : (
              <>
                <p className="text-xs leading-relaxed text-blue-300/70">
                  Decision: <span className="font-semibold text-amber-400">{chosen.label}</span>. A CSM or Manager must authorize with their Operator ID and PIN.
                </p>
                <POSCredentialPinpad active accent="amber" operatorId={supId} setOperatorId={setSupId}
                  pin={supPin} setPin={setSupPin} onSubmit={submit} loading={loading} error={error} />
                <button onClick={resetDecision} disabled={loading} className="w-full text-center text-xs text-blue-400/40 hover:text-blue-300">
                  Change decision
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}