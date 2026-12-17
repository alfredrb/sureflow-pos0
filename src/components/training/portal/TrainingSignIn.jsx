import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, GraduationCap, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import TrainingKeypad from "@/components/training/portal/TrainingKeypad";
import { trainingSignIn } from "@/lib/training";
import { getLaneRegisterId } from "@/lib/laneIdentity";

// Sign-in for the training area: the associate's own Operator ID and PIN, checked on
// the server with the same lockout as the register.
export default function TrainingSignIn({ onSignedIn }) {
  const [operatorId, setOperatorId] = useState("");
  const [pin, setPin] = useState("");
  const [field, setField] = useState("id");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setActive = field === "id" ? setOperatorId : setPin;
  // On a register, the way back is the register's own sign-on.
  const onRegister = !!getLaneRegisterId() || !!sessionStorage.getItem("pos_register_num");

  const submit = async (e) => {
    e?.preventDefault();
    if (!operatorId.trim() || !pin.trim()) { setError("Enter your Operator ID and PIN."); return; }
    setError(""); setLoading(true);
    try {
      const data = await trainingSignIn(operatorId, pin);
      if (data.ok) { onSignedIn(data); return; }
      setError(data.error || "Invalid Operator ID or PIN.");
      setPin(""); setField("pin");
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted p-4 font-body text-foreground">
      <Link to={onRegister ? "/pos" : "/"} className="absolute left-4 top-4 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> {onRegister ? "Back to register sign-on" : "Back to Home"}
      </Link>
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-brand-foreground">
        <GraduationCap className="h-6 w-6" />
      </div>
      <h1 className="font-heading text-2xl font-bold">Training Center</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Sign in with your Operator ID and PIN</p>

      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="space-y-1.5">
          <Label htmlFor="training-id">Operator ID</Label>
          <Input id="training-id" value={operatorId} onChange={(e) => setOperatorId(e.target.value)} onFocus={() => setField("id")}
            autoComplete="username" autoFocus className={`h-11 font-mono ${field === "id" ? "ring-1 ring-brand" : ""}`} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="training-pin">PIN</Label>
          <Input id="training-pin" type="password" value={pin} onChange={(e) => setPin(e.target.value)} onFocus={() => setField("pin")}
            autoComplete="current-password" className={`h-11 font-mono ${field === "pin" ? "ring-1 ring-brand" : ""}`} />
        </div>
        <TrainingKeypad
          onDigit={(d) => setActive((v) => v + d)}
          onBackspace={() => setActive((v) => v.slice(0, -1))}
          onClear={() => setActive("")}
        />
        {error && <p className="text-center text-sm font-medium text-critical">{error}</p>}
        <Button type="submit" disabled={loading} className="h-11 w-full bg-brand text-brand-foreground hover:bg-brand/90">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>
    </div>
  );
}