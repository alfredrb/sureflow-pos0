import React, { useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import useExchangeFlow from "@/hooks/useExchangeFlow";
import POSSerialVerifyDialog from "@/components/pos/POSSerialVerifyDialog";
import POSSerialDialog from "@/components/pos/POSSerialDialog";
import BetaTabs from "@/components/beta/modes/BetaTabs";
import BetaTxLookup from "@/components/beta/modes/BetaTxLookup";
import BetaEmpty from "@/components/beta/modes/BetaEmpty";
import BetaTotalRow from "@/components/beta/modes/BetaTotalRow";
import BetaModeFooter from "@/components/beta/modes/BetaModeFooter";
import BetaExchangeLines from "@/components/beta/modes/BetaExchangeLines";
import BetaExchangeReplace from "@/components/beta/modes/BetaExchangeReplace";

const signed = (n) => `${n < 0 ? "-" : "+"}$${Math.abs(n).toFixed(2)}`;

// Exchange on the beta register. Same rules as the standard Exchange tab (useExchangeFlow),
// laid out as two steps: what is coming back, then what is going out.
export default function BetaExchange({ lane }) {
  const flow = useExchangeFlow({
    operator: lane.operator, products: lane.products, loadData: lane.loadData, toast: lane.toast,
    onPreviewChange: lane.setSidePreview, onRegisterLookup: lane.registerPanelLookup,
  });
  const [tab, setTab] = useState("back");
  // A new exchange always starts on the first step.
  useEffect(() => { if (flow.step === "lookup") setTab("back"); }, [flow.step]);

  const picking = flow.step === "select" && !!flow.origTx;
  const { diff, returnedItems, replaceCart } = flow;
  const outcome = diff > 0 ? "Customer owes" : diff < 0 ? "Refund" : "Even exchange";
  const tabs = [
    { id: "back", label: `1. Coming back (${returnedItems.length})` },
    { id: "out", label: `2. Going out (${replaceCart.length})` },
  ];
  const onFirstStep = tab === "back";

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {picking && <BetaTabs tabs={tabs} value={tab} onSelect={setTab} />}
      <div className="grid flex-1 grid-cols-1 gap-8 overflow-hidden p-6 md:grid-cols-[1fr_18rem]">
        <div className="flex min-h-0 flex-col gap-3">
          {!picking && (
            <>
              <BetaTxLookup value={flow.txId} onChange={flow.setTxId} onLookUp={flow.lookUp} searching={flow.searching} />
              <BetaEmpty icon={ArrowLeftRight} title="Start an exchange" hint="Enter the transaction number from the receipt to see what was sold." />
            </>
          )}
          {picking && onFirstStep && <div className="flex-1 overflow-y-auto pr-2"><BetaExchangeLines flow={flow} /></div>}
          {picking && !onFirstStep && <BetaExchangeReplace flow={flow} />}
        </div>
        <div>
          {picking && <p className="truncate pb-2 font-mono text-sm text-muted-foreground">{flow.origTx.transaction_id}</p>}
          <BetaTotalRow label="Coming back" value={`-$${flow.returnValue.toFixed(2)}`} />
          <BetaTotalRow label="Going out" value={`+$${flow.replaceValue.toFixed(2)}`} />
          <BetaTotalRow label="Tax" value={signed(flow.netTax)} />
          <BetaTotalRow label={outcome} value={`$${Math.abs(diff).toFixed(2)}`} strong />
        </div>
      </div>
      <BetaModeFooter
        cancelLabel="Cancel exchange"
        onCancel={flow.reset}
        cancelDisabled={!picking}
        actionLabel={onFirstStep ? "Choose replacements" : "Confirm exchange"}
        onAction={onFirstStep ? () => setTab("out") : flow.confirmExchange}
        actionDisabled={!picking || returnedItems.length === 0 || (!onFirstStep && replaceCart.length === 0)}
      />

      <POSSerialVerifyDialog
        open={!!flow.returnSerialVerify}
        item={flow.returnSerialVerify ? flow.origItems[flow.returnSerialVerify.index] : null}
        mode="inventory"
        verify={flow.verifyReturnSerial}
        onVerified={flow.onReturnSerialVerified}
        onClose={() => flow.setReturnSerialVerify(null)}
      />
      <POSSerialDialog
        open={!!flow.replaceSerialCapture}
        product={flow.replaceSerialCapture?.product}
        needed={1}
        onConfirm={flow.onReplaceSerialCaptured}
        onClose={() => flow.setReplaceSerialCapture(null)}
      />
    </div>
  );
}