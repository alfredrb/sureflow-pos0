import { noReceiptMode } from "@/lib/noReceiptModes";

// Slips and numbering for the no-receipt return flows.

export function makeGiftCardNumber() {
  return "GC-" + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
}

export function buildReceiptHTML({ store, txId, operatorName, registerName, items, subtotal, tax, total, paymentMethod, giftCardNumber, customerId, mode, managerName, refusal, denialReason, limitWarn }) {
  const storeName = store?.store_name || "Supermart";
  const cfg = noReceiptMode(mode);
  const isManager = !!cfg.authRole;
  const title = refusal ? "NO-RECEIPT RETURN DENIED" : cfg.slipTitle;
  const itemsHTML = (items || []).map(i => {
    let row = `<div class="row"><span>${i.qty}x ${i.name}</span><span>$${i.total.toFixed(2)}</span></div>`;
    if (i.serial_numbers && i.serial_numbers.length) {
      row += i.serial_numbers.map(sn => `<div class="row" style="font-size:9px;padding-left:10px;"><span>SN: ${sn}</span><span></span></div>`).join("");
    }
    return row;
  }).join("");
  const refusalBlock = refusal ? `<div class="refusal">CUSTOMER ID ${customerId} IS NOT PERMITTED TO MAKE NO-RECEIPT RETURNS.${denialReason ? `<br>${denialReason}` : ""} PLEASE SEE A MANAGER.</div>` : "";
  const warnBlock = !refusal && limitWarn ? `<div class="warn">${limitWarn}</div>` : "";
  const custBlock = !refusal && customerId ? `<div class="row"><span>Customer ID:</span><span>${customerId}</span></div>` : "";
  const mgrBlock = !refusal && isManager && managerName ? `<div class="row"><span>Authorized by:</span><span>${managerName}</span></div>` : "";
  const totalsBlock = !refusal
    ? `<div class="div"></div>
       <div class="row"><span>Subtotal:</span><span>$${subtotal.toFixed(2)}</span></div>
       <div class="row"><span>Tax:</span><span>$${tax.toFixed(2)}</span></div>
       <div class="row bold"><span>REFUND TOTAL:</span><span>$${total.toFixed(2)}</span></div>
       <div class="row bold"><span>REFUND TO GIFT CARD:</span><span>${giftCardNumber}</span></div>`
    : "";
  return `<!DOCTYPE html><html><head><style>
    body{font-family:monospace;width:80mm;margin:0;padding:10mm}
    .center{text-align:center}
    .header{font-weight:bold;font-size:14px}
    .sub{font-size:11px;line-height:1.4}
    .div{border-top:1px solid #000;margin:8px 0}
    .row{display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px}
    .bold{font-weight:bold;font-size:13px}
    .title{font-weight:bold;font-size:12px;text-align:center;margin:8px 0}
    .refusal{border:2px solid #000;padding:8px;margin:10px 0;font-weight:bold;font-size:11px;text-align:center}
    .warn{border:2px solid #000;background:#fff3cd;padding:6px;margin:8px 0;font-weight:bold;font-size:10px;text-align:center}
  </style></head><body>
    <div class="center">
      <div class="header">${storeName}</div>
      ${store?.store_address ? `<div class="sub">${store.store_address}</div>` : ""}
      ${store?.store_phone ? `<div class="sub">${store.store_phone}</div>` : ""}
      <div class="div"></div>
      <div class="title">${title}</div>
      <div class="div"></div>
      <div class="row"><span>TX ID:</span><span>${txId}</span></div>
      <div class="row"><span>Date:</span><span>${new Date().toLocaleString()}</span></div>
      <div class="row"><span>Register:</span><span>${registerName}</span></div>
      <div class="row"><span>Operator:</span><span>${operatorName}</span></div>
      ${custBlock}
      ${mgrBlock}
      <div class="div"></div>
      ${itemsHTML}
      ${refusalBlock}
      ${totalsBlock}
      ${warnBlock}
      <div class="div"></div>
      <div class="sub center">No-receipt returns are logged and monitored for fraud.</div>
      <div class="sub center">Thank You!</div>
    </div>
  </body></html>`;
}

export function printDoc(html) {
  const w = window.open("", "", "width=400,height=600");
  w.document.write(html);
  w.document.close();
  w.print();
}