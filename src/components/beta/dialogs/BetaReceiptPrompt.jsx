import React from "react";
import { Check } from "lucide-react";
import POSReceipt from "@/components/POSReceipt";
import POSSlipPrintButton from "@/components/pos/POSSlipPrintButton";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaAmountBlock from "@/components/beta/dialogs/BetaAmountBlock";
import BetaReceiptPaper from "@/components/beta/dialogs/BetaReceiptPaper";
import BetaReceiptNotices from "@/components/beta/dialogs/BetaReceiptNotices";
import useLastValue from "@/hooks/useLastValue";
import { buildReceiptPrintProps } from "@/lib/receiptPrintProps";

const button = "h-12 rounded-full px-8 text-base";

// The sale's result: the change to hand back, and the receipt as it reads on paper.
// The receipt prints by itself once when this opens; Slip and Reprint print it again.
export default function BetaReceiptPrompt({ lane }) {
  const receipt = useLastValue(lane.receiptData);
  if (!receipt) return null;
  const taxExempt = receipt.taxExempt || lane.taxExemptProfile;
  const printProps = buildReceiptPrintProps({
    receiptData: receipt, taxExempt, storeConfig: lane.storeConfig, storeInfo: lane.storeInfo,
    operator: lane.operator, registerId: lane.registerId,
  });

  return (
    <BetaDialog
      open={!!lane.receiptData}
      onClose={() => { lane.setReceiptData(null); lane.setTaxExemptProfile(null); }}
      wide
      mark={<BetaDialogMark icon={Check} tone="success" />}
      title="Sale complete"
      description={`Transaction ${receipt.transactionId}`}
      keypad={<BetaReceiptPaper receipt={receipt} />}
      footer={
        <>
          <BetaDialogButton onClick={() => lane.setReceiptData(null)}>Done</BetaDialogButton>
          <POSSlipPrintButton {...printProps} toast={lane.toast} label="Slip" className={button} />
          <POSReceipt {...printProps} autoPrint label="Reprint receipt" className={`${button} bg-brand text-brand-foreground hover:bg-brand/90`} />
        </>
      }
    >
      <BetaAmountBlock label="Change due" amount={receipt.changeDue} />
      <BetaReceiptNotices receipt={receipt} taxExempt={taxExempt} />
    </BetaDialog>
  );
}