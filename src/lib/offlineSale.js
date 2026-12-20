import { queueOfflineSale } from "@/lib/relayClient";
import { toSaleLine } from "@/lib/saleLines";
import { betaStamp } from "@/lib/betaLane";
import { saleFacts } from "@/lib/saleTiming";

/**
 * Hands a completed offline sale to the relay outbox. The relay uploads it to the
 * cloud (idempotent on transaction_id) as soon as the connection returns.
 * Offline sales are cash/check only and are flagged offline_capture in the cloud.
 */
export async function submitOfflineSale({ txId, operator, registerId, cart, subtotal, tax, total, paymentMethod, amountTendered, changeDue, tenders = [], taxExemptId, timing = null }) {
  return queueOfflineSale({
    transaction_id: txId,
    operator_id: operator?.operator_id || "",
    operator_name: operator?.full_name || "",
    register_id: registerId,
    items: cart.map(toSaleLine),
    subtotal, tax, total,
    payment_method: paymentMethod,
    tenders: tenders.length ? tenders : [{ method: paymentMethod, amount: amountTendered }],
    split_tender: tenders.length > 1,
    status: "completed",
    amount_tendered: amountTendered,
    change_due: changeDue,
    offline_capture: true,
    ...betaStamp(),
    tax_exempt_id: taxExemptId || null,
    sale_date: new Date().toISOString(),
    store_id: sessionStorage.getItem("pos_store_id") || "",
    // The lane's own date, the units rung and how long the sale took, as on a sale
    // saved straight to the cloud.
    ...saleFacts(cart),
    ...(timing || {}),
  });
}