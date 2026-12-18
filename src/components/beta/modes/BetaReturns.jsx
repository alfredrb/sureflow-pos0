import React from "react";
import { RotateCcw } from "lucide-react";
import useReturnFlow from "@/hooks/useReturnFlow";
import ReturnReasonDialog from "@/components/pos/ReturnReasonDialog";
import POSSerialVerifyDialog from "@/components/pos/POSSerialVerifyDialog";
import BetaReturnTypeTabs from "@/components/beta/modes/BetaReturnTypeTabs";
import BetaReturnLines from "@/components/beta/modes/BetaReturnLines";
import BetaNoReceiptReturn from "@/components/beta/modes/BetaNoReceiptReturn";
import BetaTxLookup from "@/components/beta/modes/BetaTxLookup";
import BetaTotalRow from "@/components/beta/modes/BetaTotalRow";
import BetaNotice from "@/components/beta/modes/BetaNotice";
import BetaEmpty from "@/components/beta/modes/BetaEmpty";
import BetaModeFooter from "@/components/beta/modes/BetaModeFooter";
import BetaPinPrompt from "@/components/beta/modes/BetaPinPrompt";

// Returns on the beta register. Same rules as the standard Returns tab (useReturnFlow).
export default function BetaReturns({ lane }) {
  const flow = useReturnFlow({
    operator: lane.operator, products: lane.products, loadData: lane.loadData, toast: lane.toast,
    onPreviewChange: lane.setSidePreview, onRegisterLookup: lane.registerPanelLookup,
  });
  const tx = flow.returnTransaction;
  const pending = flow.pendingItem !== null ? flow.items[flow.pendingItem] : null;
  const kind = flow.selectedCount === 0 ? "No items selected" : flow.isPartial ? "Partial refund" : "Full refund";

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <BetaReturnTypeTabs value={flow.returnMode} onSelect={flow.selectMode} />
      {flow.returnMode !== "receipt" ? (
        <BetaNoReceiptReturn key={flow.returnMode} mode={flow.returnMode} lane={lane} onBack={() => flow.selectMode("receipt")} />
      ) : (
        <>
          <div className="grid flex-1 grid-cols-1 gap-8 overflow-hidden p-6 md:grid-cols-[1fr_18rem]">
            <div className="flex min-h-0 flex-col gap-3">
              <BetaTxLookup value={flow.returnTxId} onChange={flow.setReturnTxId} onLookUp={flow.lookUp} searching={flow.searching} />
              {!tx && <BetaEmpty icon={RotateCcw} title="Start a return" hint="Enter the transaction number from the receipt to see what was sold." />}
              {tx && Object.keys(flow.refundedQty).length > 0 && (
                <BetaNotice title="Part of this sale was already refunded.">Each item shows how many are left.</BetaNotice>
              )}
              {tx && flow.overrideOperator && <BetaNotice tone="success" title="Override approved">by {flow.overrideOperator.full_name}.</BetaNotice>}
              {tx && flow.expiredItems.length > 0 && !flow.overrideOperator && (
                <BetaNotice tone="critical" title="Return period expired.">Flagged items need a CSM or Manager PIN.</BetaNotice>
              )}
              {tx && <div className="flex-1 overflow-y-auto pr-2"><BetaReturnLines flow={flow} /></div>}
            </div>
            <div>
              {tx && (
                <>
                  <p className="truncate pb-2 font-mono text-sm text-muted-foreground">{tx.transaction_id}</p>
                  <BetaTotalRow label="Paid by" value={String(tx.payment_method || "").replace("_", " ")} />
                  <BetaTotalRow label="Original total" value={`$${(tx.total || 0).toFixed(2)}`} />
                </>
              )}
              <BetaTotalRow label="Subtotal" value={`-$${flow.returnSubtotal.toFixed(2)}`} />
              <BetaTotalRow label="Tax" value={`-$${flow.returnTax.toFixed(2)}`} />
              <BetaTotalRow label="Refund" value={`$${flow.returnTotal.toFixed(2)}`} strong />
            </div>
          </div>
          <BetaModeFooter
            cancelLabel="Cancel return"
            onCancel={flow.cancel}
            cancelDisabled={!tx}
            note={tx ? `${kind} · ${flow.selectedCount} item${flow.selectedCount === 1 ? "" : "s"}` : ""}
            actionLabel={`Refund $${flow.returnTotal.toFixed(2)}`}
            onAction={flow.confirmReturn}
            actionDisabled={flow.selectedCount === 0}
          />
        </>
      )}

      <BetaPinPrompt
        open={flow.overrideDialog}
        title="Return period override"
        description="This item is past its return period. A CSM or Manager PIN is needed to return it."
        pin={flow.overridePin}
        setPin={flow.setOverridePin}
        error={flow.overrideError}
        onSubmit={flow.handleOverrideSubmit}
        onClose={() => { flow.setOverrideDialog(false); flow.setOverridePin(""); flow.setOverrideError(""); }}
      />
      <ReturnReasonDialog
        open={flow.reasonOpen}
        items={pending ? [{ ...pending, qty: flow.isSerializedProduct(pending) ? 1 : flow.remainingQty(pending) }] : []}
        onClose={flow.onItemReasonClose}
        onComplete={flow.onItemReasonComplete}
      />
      <POSSerialVerifyDialog
        open={!!flow.serialVerify}
        item={flow.serialVerify ? flow.items[flow.serialVerify.index] : null}
        mode={flow.serialVerify?.mode || "inventory"}
        verify={flow.verifyReturnSerial}
        onVerified={flow.onSerialVerified}
        onClose={() => flow.setSerialVerify(null)}
      />
    </div>
  );
}