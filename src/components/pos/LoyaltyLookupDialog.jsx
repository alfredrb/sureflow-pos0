import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/data";
import { Award, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { keyPhoneOnPinpad, canKeyPhoneOnPinpad, formatPhone } from "@/lib/loyaltyPinpad";
import { onBetaScreen } from "@/lib/betaLane";
import BetaLoyaltyLookupPrompt from "@/components/beta/dialogs/BetaLoyaltyLookupPrompt";

export default function LoyaltyLookupDialog({ open, onClose, onApply, onLink, canApply = false, pinpadContext, toast }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [padBusy, setPadBusy] = useState(false);
  const padAvailable = canKeyPhoneOnPinpad(pinpadContext);

  // Lookup takes its value as an argument so the pinpad path and the typed path
  // share one search — the pad simply supplies the digits.
  const runLookup = useCallback(async (value) => {
    const q = String(value || "").trim();
    if (!q) { toast?.({ title: "Enter a Loyalty ID or phone", variant: "destructive" }); return; }
    setLoading(true);
    try {
      let members = await base44.entities.LoyaltyMember.filter({ loyalty_id: q });
      if (members.length === 0) members = await base44.entities.LoyaltyMember.filter({ phone: q });
      setResult(members.length === 0 ? { found: false } : { found: true, member: members[0] });
    } catch (e) {
      toast?.({ title: "Lookup failed", variant: "destructive" });
    }
    setLoading(false);
  }, [toast]);

  // The customer keys their own phone on the pad and confirms it, then the normal
  // lookup runs. A lane with no pad never reaches here and just uses the field.
  const askOnPinpad = useCallback(async () => {
    setPadBusy(true);
    const phone = await keyPhoneOnPinpad(pinpadContext);
    setPadBusy(false);
    if (!phone) return;
    setQuery(phone);
    runLookup(phone);
  }, [pinpadContext, runLookup]);

  useEffect(() => {
    if (!open) return;
    setQuery(""); setResult(null);
    if (padAvailable) askOnPinpad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // On the beta register this pop-up is drawn in the beta look. Everything above is shared.
  if (onBetaScreen()) return (
    <BetaLoyaltyLookupPrompt open={open} onClose={() => onClose()} query={query} setQuery={setQuery} result={result} loading={loading}
      padBusy={padBusy} padAvailable={padAvailable} canApply={canApply} onLookup={() => runLookup(query)} onAskPad={askOnPinpad}
      onApply={() => { onApply?.(result.member); onClose(); }} onLink={() => { onLink?.(result.member); onClose(); }}
      onAgain={() => { setResult(null); setQuery(""); }} />
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#111638] border-sky-500/20 text-white max-w-xs">
        <DialogHeader>
          <DialogTitle className="text-sky-400 text-sm flex items-center gap-2"><Award className="w-4 h-4" /> Loyalty Lookup</DialogTitle>
        </DialogHeader>
        {!result ? (
          <>
            {padBusy ? (
              <div className="bg-sky-500/10 border border-sky-500/30 rounded-lg p-4 text-center space-y-2">
                <CreditCard className="w-6 h-6 text-sky-400 mx-auto animate-pulse" />
                <p className="text-sky-300 text-sm font-bold">Customer is keying their phone</p>
                <p className="text-blue-300/60 text-xs">Ask the customer to look at the pinpad.</p>
              </div>
            ) : (
              <p className="text-blue-300/60 text-xs">Scan or enter a Loyalty ID or phone number</p>
            )}
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && runLookup(query)}
              autoFocus
              data-softkeyboard
              placeholder="LY-XXXXXXXX"
              className="bg-[#0a0e27] border-sky-500/20 text-white placeholder:text-blue-300/20"
            />
            <Button onClick={() => runLookup(query)} disabled={loading || padBusy || !query.trim()} className="w-full bg-sky-600 hover:bg-sky-500 text-white">
              {loading ? "Searching..." : "Lookup"}
            </Button>
            {padAvailable && (
              <Button onClick={askOnPinpad} disabled={padBusy || loading} variant="outline" className="w-full border-sky-500/20 text-sky-300 hover:bg-sky-500/10">
                <CreditCard className="w-4 h-4 mr-1" /> {padBusy ? "Waiting on pinpad..." : "Ask on Pinpad"}
              </Button>
            )}
          </>
        ) : result.found ? (
          <>
            <div className="bg-sky-500/10 border border-sky-500/30 rounded-lg p-4 space-y-3">
              <div>
                <p className="text-blue-300/50 text-xs">Loyalty ID</p>
                <p className="font-mono text-sm">{result.member.loyalty_id}</p>
              </div>
              <div>
                <p className="text-blue-300/50 text-xs">Name</p>
                <p className="font-medium">{result.member.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><p className="text-blue-300/50">Phone</p><p>{formatPhone(result.member.phone) || "—"}</p></div>
                <div><p className="text-blue-300/50">Email</p><p className="truncate">{result.member.email || "—"}</p></div>
              </div>
              <div>
                <p className="text-blue-300/50 text-xs">Rewards Balance</p>
                <p className="text-green-400 font-bold text-2xl">${(result.member.rewards_balance || 0).toFixed(2)}</p>
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${(result.member.status || "active") === "active" ? "bg-green-500/20 text-green-300" : "bg-gray-500/20 text-gray-300"}`}>
                {(result.member.status || "active").toUpperCase()}
              </span>
            </div>
            {canApply && result.member.status === "active" ? (
              <div className="flex gap-2">
                {(result.member.rewards_balance || 0) > 0 && (
                  <Button onClick={() => { onApply?.(result.member); onClose(); }} className="flex-1 bg-green-600 hover:bg-green-500 text-white">
                    Apply Rewards
                  </Button>
                )}
                <Button onClick={() => { onLink?.(result.member); onClose(); }} variant="outline" className="flex-1 border-sky-500/20 text-sky-300 hover:bg-sky-500/10">
                  Link Only
                </Button>
              </div>
            ) : (
              <Button onClick={onClose} variant="outline" className="w-full border-sky-500/20 text-sky-300 hover:bg-sky-500/10">
                Done
              </Button>
            )}
          </>
        ) : (
          <>
            <div className="text-center py-4"><p className="text-red-400 text-sm font-bold">No loyalty member found</p></div>
            <Button onClick={() => { setResult(null); setQuery(""); }} variant="outline" className="w-full border-sky-500/20 text-sky-300 hover:bg-sky-500/10">
              Search Again
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}