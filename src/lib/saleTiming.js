import { storeToday } from "@/lib/storeDate";

// What a lane records about a sale besides its money: the lane's own date, the units
// rung, and how long the sale took. The productivity and beta performance reports are
// totalled from these on the server, so they have to be on the sale itself.

const secs = (from, to) => Math.max(0, Math.round((to - from) / 1000));

// Units on the order. An item keyed with a quantity of 3 counts as 3 scans.
export const unitsOf = (cart) => (cart || []).reduce((s, i) => s + (Number(i.qty) || 0), 0);

// Saved on every sale a lane writes, timed or not.
export const saleFacts = (cart, now = new Date()) => ({ business_date: storeToday(now), item_count: unitsOf(cart) });

// marks are clock readings in milliseconds:
//   startedAt = the first item went on the order
//   tenderAt  = the payment screen was opened (the last time)
//   freeSince = the register screen was opened, or the previous sale was completed
// Returns nothing for an order that never had an item.
export function saleTiming({ startedAt, tenderAt, freeSince }, now = Date.now()) {
  if (!startedAt) return null;
  // A lane left open overnight has not been waiting for a customer all night.
  const sameDay = !!freeSince && storeToday(new Date(freeSince)) === storeToday(new Date(startedAt));
  return {
    // Never 0: a sale with timing is one where this is above 0.
    checkout_seconds: Math.max(1, secs(startedAt, now)),
    tender_seconds: tenderAt && tenderAt >= startedAt ? secs(tenderAt, now) : 0,
    wait_seconds: sameDay ? secs(freeSince, startedAt) : 0,
  };
}