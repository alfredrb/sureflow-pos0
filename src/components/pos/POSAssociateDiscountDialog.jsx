import React, { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { onBetaScreen } from "@/lib/betaLane";
import { associateSummary } from "@/lib/associateDiscount";
import BetaAssociateDiscountPrompt from "@/components/beta/dialogs/BetaAssociateDiscountPrompt";

const field = "bg-[#0a0e27] border-emerald-500/20 text-white text-center";

// Associate discount: the associate keys their own Operator ID and PIN. Once the
// discount is on the sale, the same key shows who it is for and takes it off. The check
// and the markdown are the lane's shared code (useAssociateDiscount).
export default function POSAssociateDiscountDialog({ discount: d }) {
  const [busy, setBusy] = useState(false);
  const pinRef = useRef(null);
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try { await d.verify(); } finally { setBusy(false); }
  };

  // On the beta register this pop-up is drawn in the beta look. Everything above is shared.
  if (onBetaScreen()) return <BetaAssociateDiscountPrompt discount={d} />;

  return (
    <Dialog open={d.open} onOpenChange={v => !v && !busy && d.close()}>
      <DialogContent className="bg-[#111638] border-emerald-500/20 text-white max-w-xs">
        <DialogHeader><DialogTitle className="text-emerald-300 text-sm">Associate Discount</DialogTitle></DialogHeader>
        {d.applied ? (
          <>
            <div className="bg-[#0a0e27] border border-emerald-500/20 rounded-lg p-3 space-y-1.5 text-xs">
              {associateSummary(d.applied, d.saved).filter(r => r.value !== "").map(r => (
                <p key={r.label} className="flex justify-between gap-3">
                  <span className="text-blue-300/60">{r.label}</span><span className="text-right font-bold text-white">{r.value}</span>
                </p>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={d.remove} variant="outline" className="flex-1 border-red-500/30 text-red-300 hover:bg-red-500/10 text-xs">Remove Discount</Button>
              <Button onClick={d.close} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs">Done</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-blue-300/60 text-xs">The associate keys their own Operator ID and PIN. You cannot ring your own discount.</p>
            <Input placeholder="Associate Operator ID" value={d.associateId} onChange={e => d.setAssociateId(e.target.value)}
              onKeyDown={e => e.key === "Enter" && pinRef.current?.focus()} className={field} autoFocus />
            <Input ref={pinRef} type="password" placeholder="Associate PIN" value={d.pin} onChange={e => d.setPin(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()} className={`${field} text-lg tracking-widest`} />
            {d.error && <p className="text-red-400 text-xs text-center">{d.error}</p>}
            <div className="flex gap-2">
              <Button onClick={d.close} disabled={busy} variant="outline" className="flex-1 border-blue-500/20 text-blue-300 hover:bg-blue-500/10 text-xs">Cancel</Button>
              <Button onClick={submit} disabled={busy} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs">{busy ? "Checking..." : "Apply Discount"}</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}