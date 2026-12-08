import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { throttledPinCheck } from '../../shared/operatorPin.ts';

// On-hand stock only changes here, and only two ways:
//  - linked to a recorded sale: the quantities come from the stored Transaction, a sale
//    and a void each apply once, and a return can never restock more than was sold
//  - a manual adjustment: an admin account or a manager's verified credentials, limited
//    to their own store, and written to the audit trail
// Every change is kept in StockMovement, which is what makes the "once" checks hold.
const FRESH_MS = 24 * 60 * 60 * 1000;
const bad = (error, status = 400) => Response.json({ error }, { status });

function sumAdjustments(list) {
  if (!Array.isArray(list) || list.length === 0 || list.length > 200) return null;
  const out = {};
  for (const a of list) {
    const d = Number(a?.delta);
    if (!a?.sku || !Number.isFinite(d) || Math.abs(d) > 1000) return null;
    out[String(a.sku)] = (out[String(a.sku)] || 0) + d;
  }
  return out;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return bad('Unauthorized', 401);
    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const txId = String(body.transaction_id || '').trim();

    let deltas = {};
    let kind = 'manual';
    let stores = null; // null = no store limit
    let operatorId = '';
    let approvedBy = '';

    if (txId) {
      kind = String(body.reason || '');
      if (!['sale', 'void', 'return'].includes(kind)) return bad('reason must be sale, void or return');
      const tx = (await db.Transaction.filter({ transaction_id: txId }))[0];
      if (!tx) return bad('Transaction not found', 404);
      operatorId = tx.operator_id || '';
      const reg = tx.store_id ? null : (await db.Register.filter({ register_id: tx.register_id }))[0];
      const store = tx.store_id || reg?.store_id || '';
      if (user.role !== 'admin' && user.home_store_id && store && user.home_store_id !== store) {
        return bad('This sale belongs to another store', 403);
      }
      if (store) stores = [store];

      const sold = {};
      for (const i of tx.items || []) if (i?.sku) sold[i.sku] = (sold[i.sku] || 0) + Number(i.qty || 0);
      const prior = await db.StockMovement.filter({ transaction_id: txId });

      if (kind === 'sale') {
        if (tx.status !== 'completed') return bad('Only a completed sale moves stock', 409);
        if (Date.now() - new Date(tx.created_date).getTime() > FRESH_MS) return bad('This sale is too old to apply to stock', 409);
        if (prior.some((m) => m.kind === 'sale')) return Response.json({ updated: 0, already_applied: true });
        for (const sku of Object.keys(sold)) deltas[sku] = -sold[sku];
      } else if (kind === 'void') {
        if (tx.status !== 'voided' || !tx.void_approved_by_operator_id) return bad('This sale is not a manager-approved void', 409);
        if (Date.now() - new Date(tx.voided_at || 0).getTime() > FRESH_MS) return bad('This void is too old to apply to stock', 409);
        if (prior.some((m) => m.kind === 'void')) return Response.json({ updated: 0, already_applied: true });
        deltas = sold;
      } else {
        const asked = sumAdjustments(body.adjustments);
        if (!asked) return bad('adjustments must be a list of 1-200 items, each with a sku and a delta within ±1000');
        const returned = {};
        for (const m of prior) if (m.kind === 'return') returned[m.sku] = (returned[m.sku] || 0) + Number(m.delta || 0);
        for (const sku of Object.keys(asked)) {
          if (!(asked[sku] > 0)) return bad('A return can only add stock');
          if (asked[sku] + (returned[sku] || 0) > (sold[sku] || 0)) return bad(`Cannot restock more of ${sku} than was sold`, 409);
        }
        deltas = asked;
      }
    } else {
      const asked = sumAdjustments(body.adjustments);
      if (!asked) return bad('adjustments must be a list of 1-200 items, each with a sku and a delta within ±1000');
      if (user.role === 'admin') {
        approvedBy = user.full_name || user.email || 'Admin';
        if (user.admin_role && user.admin_role !== 'hq_admin' && user.home_store_id) {
          stores = [user.home_store_id, ...(user.serviced_store_ids || [])];
        }
      } else {
        const mgr = await throttledPinCheck(base44, user.id, {
          operator_id: body.manager_id, pin: body.manager_pin, roles: ['manager'], require_active: true,
        });
        if (!mgr.ok) return bad(mgr.error || 'Manager approval required', 403);
        const store = mgr.operator.home_store_id || mgr.operator.store_id || '';
        if (!store) return bad('This manager is not assigned to a store', 403);
        stores = [store];
        approvedBy = mgr.operator.full_name;
        operatorId = mgr.operator.operator_id;
      }
      deltas = asked;
    }

    const skus = Object.keys(deltas);
    if (!skus.length) return Response.json({ updated: 0 });
    const prods = (await db.Product.filter({ sku: { $in: skus } }))
      .filter((p) => !p.store_id || !stores || stores.includes(p.store_id));
    if (kind === 'manual' && prods.length === 0) return bad('No matching products in your store', 403);

    // The ledger is written first so a retried call can never apply the same sale twice.
    await db.StockMovement.bulkCreate(skus.map((sku) => ({
      transaction_id: txId, kind, sku, delta: deltas[sku], store_id: stores ? stores[0] : '',
      operator_id: operatorId, approved_by: approvedBy, note: String(body.note || '').slice(0, 200),
    })));
    const updates = prods.map((p) => ({ id: p.id, stock_qty: Math.max(0, (p.stock_qty || 0) + (deltas[p.sku] || 0)) }));
    if (updates.length) await db.Product.bulkUpdate(updates);

    if (kind === 'manual') {
      await db.AuditTrail.create({
        action: 'Manual Stock Adjustment',
        category: 'other',
        description: `${approvedBy} adjusted on-hand stock for ${prods.length} product(s): ${prods.map((p) => `${p.sku} ${deltas[p.sku] > 0 ? '+' : ''}${deltas[p.sku]}`).join(', ')}.${body.note ? ` Note: ${String(body.note).slice(0, 200)}` : ''}`,
        store_id: stores ? stores[0] : '',
        actor_id: operatorId || user.id,
        actor_name: approvedBy,
        actor_role: user.role === 'admin' ? 'admin' : 'manager',
        page: '/admin/inventory',
        changes: prods.map((p) => ({ field: `stock_qty ${p.sku}`, from: String(p.stock_qty || 0), to: String(Math.max(0, (p.stock_qty || 0) + deltas[p.sku])) })),
      });
    }
    return Response.json({ updated: updates.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}