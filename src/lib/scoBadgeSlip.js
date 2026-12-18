// Printed operator barcode (self-checkout attendant badge). The code prints as a
// CODE128 barcode so the attendant scans it at the lane instead of keying credentials
// in front of customers. The slip is laid out like a 4690 operator barcode: the store
// header, the ST# / OP# / TE# / TR# line, the barcode, and the time it was printed.
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import { printNoticeSlip, wrapNotice } from "@/lib/noticeSlip";
import { laneNumber } from "@/lib/registerLabel";

export async function printScoBadgeSlip(badge, operator) {
  const expires = new Date(badge.expires_at);
  const store = badge.store_id ? (await base44.entities.Store.filter({ store_number: badge.store_id }))[0] : null;
  const cityLine = [store?.address_city, [store?.address_state, store?.address_zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  // TR# is the register's next transaction number: one more than the sales rung on it.
  const rung = await base44.entities.Transaction.count({
    register_id: badge.issued_register_id,
    ...(badge.store_id ? { store_id: badge.store_id } : {}),
  });
  const tr = String((rung + 1) % 10000).padStart(4, "0");

  await printNoticeSlip({
    layout: "operator_barcode",
    barcode: badge.badge_code,
    address: [store?.address_street, cityLine].filter(Boolean).map(l => l.toUpperCase()),
    identity: `ST# ${badge.store_id || "0000"} OP# ${badge.operator_id} TE# ${laneNumber(badge.issued_register_id) || "00"} TR# ${tr}`,
    stamp: format(new Date(badge.issued_at), "MM/dd/yyyy HH:mm:ss"),
    // A store controller that has not taken the printer update yet does not know the
    // layout above and prints these lines as its usual notice slip instead.
    heading: "SELF CHECKOUT BADGE",
    lines: [
      `ATTENDANT  ${String(badge.operator_name || "").toUpperCase()}`,
      `OPERATOR   ${badge.operator_id}`,
      `BADGE      ${badge.badge_code}`,
      `EXPIRES    ${expires.toLocaleString()}`,
      "",
      ...wrapNotice("Scan this slip at a self-checkout lane to sign on as its attendant."),
      "",
      ...wrapNotice("This badge stops working at the end of your shift. Print a new one at the start of your next shift."),
      "",
      ...wrapNotice("Do not share this slip. It signs on under your name and everything done with it is recorded against you."),
    ],
    footer: "***KEEP WITH YOU — NOT A RECEIPT***",
  }, operator);
}