import React from "react";
import { Ban, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import useNoReceiptReturn from "@/hooks/useNoReceiptReturn";
import POSSerialVerifyDialog from "@/components/pos/POSSerialVerifyDialog";
import BetaPinPrompt from "@/components/beta/modes/BetaPinPrompt";
import BetaEmpty from "@/components/beta/modes/BetaEmpty";
import BetaNoReceiptItems from "@/components/beta/modes/BetaNoReceiptItems";

const pill = "h-12 rounded-full px-6 text-base";

// A no-receipt return on the beta register. Same rules as the standard register's
// (useNoReceiptReturn): who approves, the customer ID check, refund to a new gift card.
export default function BetaNoReceiptReturn({ mode, lane, onBack, backLabel = "Back to receipt return" }) {
  const nr = useNoReceiptReturn({
    mode, operator: lane.operator, products: lane.products, loadData: lane.loadData, toast: lane.toast,
    onPreviewChange: lane.setSidePreview,
  });
  const { cfg, managerAuth } = nr;
  const who = cfg.authRole === "manager" ? "Manager" : "CSM or Manager";
  const needsAuth = nr.isManager && !managerAuth;
  const askCustomer = nr.needsCustomerId && !needsAuth && !nr.customerVerified && !nr.blocked;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {needsAuth && <BetaEmpty icon={ShieldCheck} title={`${who} approval needed`} hint={`A ${who} PIN is needed to start a ${cfg.title}.`} />}

      {askCustomer && (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-6 pt-10">
          <h1 className="font-heading text-2xl text-foreground">{cfg.title}</h1>
          <p className="text-base text-muted-foreground">Enter the customer's ID number. No-receipt returns are counted against it.</p>
          <Input
            value={nr.customerId}
            onChange={e => nr.setCustomerId(e.target.value)}
            onKeyDown={e => e.key === "Enter" && nr.lookupCustomer()}
            placeholder="Customer ID number"
            data-softkeyboard=""
            className="h-14 font-mono text-lg md:text-lg"
          />
          {managerAuth && <p className="text-sm text-muted-foreground">Authorized by {managerAuth.full_name}</p>}
          <div className="flex gap-3">
            <Button variant="outline" className={pill} onClick={onBack}>{backLabel}</Button>
            <Button className={`${pill} flex-1 bg-brand text-brand-foreground hover:bg-brand/90`} disabled={!nr.customerId.trim()} onClick={nr.lookupCustomer}>Continue</Button>
          </div>
        </div>
      )}

      {nr.blocked && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-critical text-critical-foreground"><Ban className="h-8 w-8" /></span>
          <h1 className="font-heading text-2xl text-foreground">Customer blocked</h1>
          <p className="max-w-md text-base text-muted-foreground">
            Customer ID <span className="font-mono font-semibold text-foreground">{nr.customerId}</span> {nr.blockReason || "is disabled from making no-receipt returns."} A denial receipt has been printed. See a manager.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" className={pill} onClick={nr.newCustomer}>New customer</Button>
            <Button variant="outline" className={pill} onClick={onBack}>{backLabel}</Button>
          </div>
        </div>
      )}

      {nr.readyForItems && <BetaNoReceiptItems nr={nr} onBack={onBack} backLabel={backLabel} />}

      <BetaPinPrompt
        open={needsAuth}
        title={cfg.title}
        description={`A ${who} PIN is needed.${nr.needsCustomerId ? "" : " No customer ID will be captured for this return."}`}
        pin={nr.managerPin}
        setPin={nr.setManagerPin}
        error={nr.managerError}
        busy={nr.authorizing}
        onSubmit={nr.authorizeManager}
        onClose={onBack}
      />
      <POSSerialVerifyDialog
        open={!!nr.serialVerify}
        item={nr.serialVerify?.product}
        mode="inventory"
        verify={nr.verifyInventorySerial}
        onVerified={nr.onSerialVerified}
        onClose={() => nr.setSerialVerify(null)}
      />
    </div>
  );
}