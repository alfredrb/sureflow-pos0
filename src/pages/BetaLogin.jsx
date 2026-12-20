import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/data";
import { Button } from "@/components/ui/button";
import BetaSignInDialog from "@/components/beta/BetaSignInDialog";
import BetaSupervisorGate from "@/components/beta/BetaSupervisorGate";
import POSTrainingDueDialog from "@/components/pos/POSTrainingDueDialog";
import { checkSignOn } from "@/lib/betaSignOn";
import { fetchDueTraining } from "@/lib/training";
import { getLaneRegisterId } from "@/lib/laneIdentity";
import { loadLaneBetaMode } from "@/lib/betaLane";
import { resolveRelayFromStore } from "@/lib/laneRelayResolve";
import { runSignOnUpdateNotices } from "@/lib/signOnUpdateNotice";
import usePoleWelcome from "@/hooks/usePoleWelcome";

const ART = "https://media.base44.com/images/public/6a42d5b340732607e237e3b7/d5366004bcf997b237bf1ab64952c60b_generated_image.png";

// Beta register welcome screen with its own associate sign-in.
export default function BetaLogin() {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [registerNum, setRegisterNum] = useState("");
  const [registerChecked, setRegisterChecked] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gate, setGate] = useState(null);
  const [trainingDue, setTrainingDue] = useState(null);
  const pinRef = useRef("");

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  // The lane keeps the register it already has: its boot identity, or the one picked
  // on the standard sign-on screen.
  useEffect(() => {
    const id = getLaneRegisterId() || sessionStorage.getItem("pos_register_num");
    if (!id) { setRegisterChecked(true); return; }
    base44.entities.Register.filter({ register_id: id }).then(async regs => {
      const reg = regs[0];
      if (!reg) { setRegisterChecked(true); return; }
      if (reg.feature_self_checkout) { navigate("/sco"); return; }
      // The beta is off for this lane: switched off in Admin > Registers, or not yet
      // switched on for its store by HQ.
      const mode = await loadLaneBetaMode(reg);
      sessionStorage.setItem("pos_beta_mode", mode);
      if (mode === "off") { navigate("/pos", { replace: true }); return; }
      sessionStorage.setItem("pos_register_num", reg.register_id);
      if (reg.store_id) sessionStorage.setItem("pos_store_id", reg.store_id);
      resolveRelayFromStore(reg.store_id).catch(() => {});
      setRegisterNum(reg.register_id);
      setRegisterChecked(true);
    });
  }, []);

  usePoleWelcome(registerNum);

  const openRegister = async (op) => {
    sessionStorage.setItem("pos_operator", JSON.stringify(op));
    await runSignOnUpdateNotices(op);
    navigate("/beta/register");
  };

  const finish = async (op) => {
    const courses = await fetchDueTraining(op.operator_id, pinRef.current);
    if (courses.length) { setTrainingDue({ operator: op, courses }); return; }
    await openRegister(op);
  };

  const signIn = async (operatorId, pin) => {
    setLoading(true);
    setError("");
    pinRef.current = pin;
    try {
      const res = await checkSignOn(operatorId, pin);
      if (res.status === "rejected") { setError(`${res.title}. ${res.message}`); return false; }
      if (res.status === "ok") await finish(res.operator);
      else setGate(res);
      setSignInOpen(false);
      return true;
    } catch {
      setError("Sign in failed. Try again.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background font-body text-foreground">
      <header className="flex h-14 flex-shrink-0 items-center justify-between bg-foreground px-5 text-background">
        <div className="flex items-center gap-3">
          <span className="text-lg">Checkout</span>
          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brand-foreground">Beta</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="font-mono text-background/70">{registerNum || "No register"}</span>
          <span>{time.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span>
          <Link to="/pos?standard=1" className="rounded-full border border-background/30 px-3 py-1 text-xs hover:bg-background/10">Standard register</Link>
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-2">
        <img src={ART} alt="Checkout counter with a register and products" className="hidden h-full w-full object-contain object-bottom md:block" />
        <div className="flex flex-col items-center justify-center gap-4 p-10 text-center md:items-end md:text-right">
          <h1 className="font-heading text-5xl font-light">Welcome Associate!</h1>
          {registerChecked && !registerNum ? (
            <p className="max-w-sm text-lg text-muted-foreground">
              No register is selected on this terminal. Pick one on the standard sign-on screen first.
            </p>
          ) : (
            <p className="text-lg text-muted-foreground">Sign in to get started.</p>
          )}
          <Button
            variant="outline"
            disabled={!registerNum}
            onClick={() => { setError(""); setSignInOpen(true); }}
            className="mt-2 h-14 rounded-full border-foreground/60 px-10 text-lg"
          >
            Sign in
          </Button>
        </div>
      </main>

      <BetaSignInDialog open={signInOpen} onClose={() => setSignInOpen(false)} onSubmit={signIn} loading={loading} error={error} />

      <BetaSupervisorGate
        gate={gate}
        onApproved={(op) => { setGate(null); finish(op); }}
        onCancel={() => setGate(null)}
      />

      {trainingDue && (
        <POSTrainingDueDialog
          operator={trainingDue.operator}
          courses={trainingDue.courses}
          registerId={registerNum}
          onContinue={() => openRegister(trainingDue.operator)}
          onTraining={() => navigate("/training")}
          onCancel={() => setTrainingDue(null)}
        />
      )}
    </div>
  );
}