import React, { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import BetaReceiptRow from "@/components/beta/dialogs/BetaReceiptRow";
import BetaReceiptTotals from "@/components/beta/dialogs/BetaReceiptTotals";

// The receipt as it reads on paper, shown beside the sale's result. The transaction
// barcode is drawn here, once this is on screen.
export default function BetaReceiptPaper({ receipt }) {
  const barcode = useRef(null);
  useEffect(() => {
    try { JsBarcode(barcode.current, receipt.transactionId, { format: "CODE128", width: 2, height: 50, displayValue: true }); }
    catch (e) { console.error("Barcode generation error:", e); }
  }, [receipt.transactionId]);

  return (
    <div className="max-h-[60vh] self-start overflow-y-auto rounded-lg border border-border bg-muted p-4 font-mono text-sm text-foreground">
      <p className="border-b border-border pb-2 text-center font-bold">RECEIPT</p>
      <div className="space-y-1 py-2">
        <p>TX ID: {receipt.transactionId}</p>
        <p>Date: {new Date(receipt.completedAt).toLocaleString()}</p>
        <p>Register: {receipt.registerName}</p>
        <p>Operator: {receipt.operatorName}</p>
      </div>
      <div className="space-y-1 border-y border-border py-2">
        {receipt.items.map((item, idx) => (
          <div key={idx}>
            <BetaReceiptRow label={`${item.qty}x ${item.name}`} amount={item.total} />
            {(item.serial_numbers || []).map((sn, i) => (
              <p key={i} className="pl-2 text-xs text-muted-foreground">SN: {sn}</p>
            ))}
          </div>
        ))}
      </div>
      <BetaReceiptTotals receipt={receipt} />
      <div className="border-t border-border pt-3">
        <svg ref={barcode} className="mx-auto h-auto max-w-full" />
        <p className="mt-2 text-center text-xs text-muted-foreground">Thank you!</p>
      </div>
    </div>
  );
}