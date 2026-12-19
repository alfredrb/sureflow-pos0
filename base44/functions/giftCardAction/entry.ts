import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { throttledPinCheck } from '../../shared/operatorPin.ts';

// Every gift card balance change runs here, computed from the stored balance —
// a lane can no longer write an arbitrary balance onto a card.
// The acting operator is looked up on the server rather than taken from the request.
// Reload, lost/stolen reissue and cash out each need a second person: a manager's
// verified credentials. A reload also records its cash payment as a sale, so value
// can never be added to a card without a matching payment on the books.
const MAX_RELOAD = 500;

function entry(type, amount, balance, ctx, note = '', id = '') {
  return {
    transaction_id: id || `GC-${type.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
    amount: +Number(amount).toFixed(2), transaction_date: new Date().toISOString(),
    operator_id: ctx.operator_id || '', operator_name: ctx.operator_name || '', register_id: ctx.register_id || '',
    type, remaining_balance: +Number(balance).toFixed(2), note,
  };
}
const newNumber = () => `GC-${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`.substring(0, 20);
const bad = (error, status = 400) => Response.json({ error }, { status });

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return bad('Unauthorized', 401);
    const body = await req.json().catch(() => ({}));
    const { action, card_number } = body;
    if (!card_number) return bad('card_number is required');
    const svc = base44.asServiceRole.entities;
    const db = svc.GiftCard;

    // Who is acting, and where — resolved from stored records.
    const operatorId = String(body.operator_id || '').trim();
    const registerId = String(body.register_id || '').trim();
    const [ops, regs] = await Promise.all([
      operatorId ? svc.Operator.filter({ operator_id: operatorId }) : [],
      registerId ? svc.Register.filter({ register_id: registerId }) : [],
    ]);
    const op = ops.find((o) => o.status === 'active') || null;
    const reg = regs[0] || null;
    // A self-checkout lane has no cashier; it may only redeem.
    const selfCheckout = !op && operatorId === 'SCO' && !!reg?.feature_self_checkout && action === 'redeem';
    if (!op && !selfCheckout) return bad('Operator not recognized', 403);
    const ctx = {
      operator_id: op ? op.operator_id : 'SCO',
      operator_name: op ? op.full_name : 'Self Checkout',
      register_id: reg ? reg.register_id : '',
    };
    const storeId = reg?.store_id || '';

    // Second-person approval, re-checked here so the browser cannot skip it.
    const managerApproval = async () => {
      const mgr = await throttledPinCheck(base44, user.id, {
        operator_id: body.manager_id, pin: body.manager_pin, roles: ['manager'], require_active: true,
      });
      if (!mgr.ok) return { error: bad(mgr.error || 'Manager approval required', 403) };
      if (mgr.operator.operator_id === ctx.operator_id) return { error: bad('A different manager must approve this', 403) };
      return { manager: mgr.operator };
    };

    const card = (await db.filter({ card_number: String(card_number).trim() }))[0];
    if (!card) return bad('Gift card not found', 404);
    const bal = +(card.balance || 0).toFixed(2);
    const history = card.transactions || [];

    if (action === 'redeem') {
      const amt = +Number(body.amount).toFixed(2);
      if (!(amt > 0)) return bad('Amount must be greater than zero');
      if (card.status !== 'active') return bad('Gift card is not active');
      if (amt > bal) return bad(`Insufficient balance. Card has $${bal.toFixed(2)}`);
      const nb = +(bal - amt).toFixed(2);
      await db.update(card.id, { balance: nb, transactions: [...history, entry('redemption', -amt, nb, ctx, String(body.transaction_id || '').slice(0, 60))] });
      return Response.json({ balance: nb });
    }
    if (action === 'reload') {
      const amt = +Number(body.amount).toFixed(2);
      if (!(amt > 0) || amt > MAX_RELOAD) return bad(`Reload must be between $0.01 and $${MAX_RELOAD}`);
      if (card.status === 'lost') return bad('This card was reported lost');
      if (!reg) return bad('Register not recognized', 403);
      const approval = await managerApproval();
      if (approval.error) return approval.error;
      const mgr = approval.manager;
      // The cash taken at the desk goes on the books as a sale before any value is added.
      const payId = `GCR-${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      await svc.Transaction.create({
        transaction_id: payId, sale_date: new Date().toISOString(),
        operator_id: ctx.operator_id, operator_name: ctx.operator_name, register_id: ctx.register_id,
        items: [{ sku: 'GC-RELOAD', name: `Gift Card Reload ${card.card_number}`, qty: 1, price: amt, total: amt }],
        subtotal: amt, tax: 0, total: amt, payment_method: 'cash',
        tenders: [{ method: 'cash', amount: amt, reference: card.card_number }],
        amount_tendered: amt, change_due: 0, status: 'completed', giftcard_number: card.card_number,
        override_operator_id: mgr.operator_id, override_operator_name: mgr.full_name, store_id: storeId,
        // The reload was taken at the beta register's service desk.
        ...(body.beta_register === true ? { beta_register: true } : {}),
      });
      const nb = +(bal + amt).toFixed(2);
      const e = entry('reload', amt, nb, ctx, `Paid in cash — approved by ${mgr.full_name}`, payId);
      await db.update(card.id, { balance: nb, status: 'active', store_id: card.store_id || storeId, transactions: [...history, e] });
      return Response.json({ balance: nb, entry: e, transaction_id: payId });
    }
    if (action === 'cash_out') {
      const approval = await managerApproval();
      if (approval.error) return approval.error;
      await db.update(card.id, { balance: 0, status: 'inactive', transactions: [...history, entry('cash_out', -bal, 0, ctx, `Cash paid out — approved by ${approval.manager.full_name}`)] });
      return Response.json({ balance: bal });
    }
    if (action === 'lost_reissue') {
      if (card.status === 'lost') return bad('This card was already reissued');
      const approval = await managerApproval();
      if (approval.error) return approval.error;
      const mgrName = approval.manager.full_name;
      const reason = String(body.reason || 'Reported lost or stolen').slice(0, 200);
      const replacement = newNumber();
      await db.update(card.id, {
        balance: 0, status: 'lost', replaced_by_card_number: replacement,
        notes: [card.notes, `${reason} — balance $${bal.toFixed(2)} moved to ${replacement}, approved by ${mgrName}`].filter(Boolean).join(' | '),
        transactions: [...history, entry('lost_reissue', -bal, 0, ctx, `Balance moved to ${replacement} — approved by ${mgrName}`)],
      });
      const created = await db.create({
        card_number: replacement, balance: bal, original_amount: bal, purchase_date: new Date().toISOString(),
        purchased_by_operator_id: ctx.operator_id, purchased_by_operator_name: ctx.operator_name,
        register_id: ctx.register_id, store_id: storeId || card.store_id || '', status: 'active',
        replaces_card_number: card.card_number, notes: `Replacement for ${card.card_number} (${reason})`,
        transactions: [entry('lost_reissue', bal, bal, ctx, `Balance transferred from ${card.card_number} — approved by ${mgrName}`)],
      });
      return Response.json({ replacement, balance: bal, created });
    }
    return bad('Unknown action');
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}