import { base44 } from "@/api/data";
import { recordSerializedSales } from "@/lib/serialUtils";
import { toSaleLine } from "@/lib/saleLines";
import { betaStamp } from "@/lib/betaLane";
import { saleFacts } from "@/lib/saleTiming";
import { associateStamp } from "@/lib/associateDiscount";

// Shared shape of every receipt the POS shows/prints after a sale.
export function buildReceipt({
  txId, operator, registerId, cart, subtotal, tax, total,
  paymentMethod, amountTendered, changeDue, tenders = [],
  loyaltyAppliedAmount = 0, rewardsEarned = 0, loyaltyMember = null,
  newBalance = null, taxExempt = null,
}) {
  return {
    transactionId: txId,
    // When the sale was completed. The receipt on screen shows this, not a running clock.
    completedAt: new Date().toISOString(),
    operatorName: operator?.full_name || "",
    registerName: registerId,
    items: cart, subtotal, tax, total,
    paymentMethod,
    amountTendered,
    changeDue,
    tenders,
    rewardsApplied: loyaltyAppliedAmount,
    rewardsEarned,
    loyaltyMember: loyaltyMember
      ? { name: loyaltyMember.name, loyalty_id: loyaltyMember.loyalty_id, rewards_balance: newBalance ?? loyaltyMember.rewards_balance }
      : null,
    newBalance,
    taxExempt,
  };
}

// Decrements on-hand stock for each sold line.
// The server reads the quantities from the recorded sale, once per sale.
async function decrementStock(cart, products, txId) {
  if (cart.some(i => products.some(p => p.sku === i.sku))) {
    await base44.functions.invoke("adjustStock", { transaction_id: txId, reason: "sale" });
  }
}

// Applies redeemed + earned rewards to the member record. Returns the new balance.
async function applyLoyalty(loyaltyMember, loyaltyAppliedAmount, rewardsEarned) {
  if (!loyaltyMember) return null;
  try {
    const fresh = await base44.entities.LoyaltyMember.filter({ loyalty_id: loyaltyMember.loyalty_id });
    if (fresh.length === 0) return null;
    const m = fresh[0];
    const nb = +((m.rewards_balance || 0) - loyaltyAppliedAmount + rewardsEarned).toFixed(2);
    await base44.entities.LoyaltyMember.update(m.id, {
      rewards_balance: nb,
      lifetime_points: +((m.lifetime_points || 0) + rewardsEarned).toFixed(2),
    });
    return nb;
  } catch {
    return null;
  }
}

// Writes the sale, stock, serial and loyalty records for a standard tender.
// Returns the member's new rewards balance (or null).
export async function commitSaleTransaction({
  txId, operator, registerId, storeId, cart, products,
  subtotal, tax, total, paymentMethod, amountTendered, changeDue, tenders = [],
  trainingMode = false, taxExemptId = "", loyaltyMember = null,
  loyaltyAppliedAmount = 0, rewardsEarned = 0, giftCardNumber = null,
  rewardsConfirmedOnPinpad = false, selfCheckout = false, timing = null,
  associate = null,
}) {
  await base44.entities.Transaction.create({
    transaction_id: txId,
    operator_id: operator.operator_id,
    operator_name: operator.full_name,
    register_id: registerId,
    items: cart.map(toSaleLine),
    subtotal, tax, total,
    payment_method: paymentMethod,
    // Full breakdown of a split sale. payment_method above stays the primary
    // tender so existing reports and roll-ups read one value as before.
    // Only the schema's tender fields are stored — a cheque tender also carries
    // account_last4 in memory for the receipt, which must not be persisted.
    tenders: tenders.length
      ? tenders.map((t) => ({ method: t.method, amount: t.amount, ...(t.reference ? { reference: t.reference } : {}) }))
      : [{ method: paymentMethod, amount: amountTendered }],
    split_tender: tenders.length > 1,
    status: "completed",
    amount_tendered: amountTendered,
    change_due: changeDue,
    training_mode: trainingMode,
    ...(giftCardNumber ? { giftcard_number: giftCardNumber } : {}),
    tax_exempt_id: taxExemptId || null,
    loyalty_id: loyaltyMember?.loyalty_id || null,
    loyalty_member_name: loyaltyMember?.name || null,
    rewards_earned: rewardsEarned,
    rewards_applied: loyaltyAppliedAmount,
    // Only true when the customer themselves approved the redemption on the pad.
    rewards_confirmed_on_pinpad: loyaltyAppliedAmount > 0 && rewardsConfirmedOnPinpad,
    // Customer-operated sale at a self-checkout lane — lets reports and LP split
    // SCO volume from cashiered volume on one field.
    ...(selfCheckout ? { self_checkout: true, self_checkout_register_id: registerId } : {}),
    // Rung on the beta register screen.
    ...betaStamp(),
    // The store this lane belongs to, saved on the sale itself. A sale placed only by
    // its lane moves when the lane is moved to another store, and belongs to no store
    // once the lane is removed. A lane with no store saves nothing here.
    ...(storeId ? { store_id: storeId } : {}),
    // The lane's own date and the units rung, on every sale. A cashiered lane also
    // sends how long the sale took; a self-checkout lane does not time its sales.
    ...saleFacts(cart),
    ...(timing || {}),
    // The associate discount, when the sale has one: who the associate was and what it
    // came to. The associate's monthly limit is counted from this.
    ...associateStamp(cart, associate),
  });
  await decrementStock(cart, products, txId);
  try { await recordSerializedSales({ items: cart, transactionId: txId, operator, storeId }); } catch {}
  return applyLoyalty(loyaltyMember, loyaltyAppliedAmount, rewardsEarned);
}

// Validates a gift card tender. Returns { error } or { result } for the confirm dialog.
export async function lookupGiftCardTender(cardNumber, amount) {
  const cards = await base44.entities.GiftCard.filter({ card_number: cardNumber.trim() });
  if (cards.length === 0) return { error: "Gift card not found" };
  const card = cards[0];
  if (card.status !== "active") return { error: "Gift card is not active" };
  const chargeAmount = parseFloat(amount);
  if (!(chargeAmount > 0)) return { error: "Amount must be greater than zero" };
  if (chargeAmount > card.balance) {
    return { result: { approved: false, card, message: `Insufficient balance. Card has $${card.balance.toFixed(2)}, but $${chargeAmount.toFixed(2)} was requested.` } };
  }
  return { result: { approved: true, card, chargeAmount, message: `Payment approved. New balance: $${(card.balance - chargeAmount).toFixed(2)}` } };
}

// Deducts the gift card balance, then writes the sale exactly like any other tender.
export async function commitGiftCardSale({ card, chargeAmount, ...saleArgs }) {
  await base44.functions.invoke("giftCardAction", {
    action: "redeem", card_number: card.card_number, amount: chargeAmount,
    operator_id: saleArgs.operator?.operator_id, operator_name: saleArgs.operator?.full_name,
    register_id: sessionStorage.getItem("pos_register_num") || "",
  });
  return commitSaleTransaction({
    ...saleArgs,
    paymentMethod: "giftcard",
    amountTendered: chargeAmount,
    changeDue: 0,
    giftCardNumber: card.card_number,
  });
}