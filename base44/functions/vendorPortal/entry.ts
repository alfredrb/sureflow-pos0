import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { throttledPinCheck } from '../../shared/operatorPin.ts';
import { listAll } from '../../shared/listAll.ts';
import { bad, refused, expired, slow, openSession, findSession, hasEnded } from '../../shared/portalSession.ts';

// The Vendor Portal. A vendor signs in on a store computer with their own Operator ID
// and PIN, which opens a short session, and is shown their own company's products and
// sales. The figures are worked out here for the session's Company ID, so a browser is
// never sent another company's lines. Nothing here writes to products or sales.
//   sign_in / dashboard / sign_out
const SESSION_HOURS = 0.5; // a look-up on a shared store computer, so kept short
const REPORT_DAYS = 30;
const RECENT_ROWS = 25;
const ENDED = 'Your session has ended. Sign in again.';
const money = (n) => Math.round(n * 100) / 100;

// A return is its own record: RET- with a receipt, or flagged no_receipt without one.
// Every other record that is not voided is a sale, an exchange's replacement items included.
const isReturn = (t) => t.no_receipt === true || String(t.transaction_id || '').startsWith('RET-');
// When the sale happened, in UTC, as the first 19 characters of an ISO timestamp.
const whenOf = (t) => String(t.sale_date || t.created_date || '').slice(0, 19);

// The vendor operator and their company, only while both are active.
async function vendorFor(svc, operatorId) {
  const op = (await svc.Operator.filter({ operator_id: operatorId })).find((o) => o.role === 'vendor' && o.status === 'active');
  if (!op || !op.company_id) return null;
  const company = (await svc.VendorCompany.filter({ company_id: op.company_id }))[0];
  if (!company || company.status !== 'active') return null;
  return { op, company };
}

const publicVendor = ({ op, company }) => ({
  operator_id: op.operator_id, full_name: op.full_name, company_id: company.company_id, company_name: company.company_name,
});

async function reportFor(svc, company) {
  const own = (p) => p.vendor_company_id === company.company_id;
  const products = await listAll(svc.Product, { query: { vendor_company_id: company.company_id } });
  const skus = [...new Set(products.map((p) => p.sku))];
  // A sale line carries only a SKU, and a store can keep its own product under a SKU the
  // chain or another store also uses. A line counts for this company only when every
  // product that store sells under the SKU is theirs, so another owner's sale is never
  // counted as theirs.
  const sellers = skus.length ? await listAll(svc.Product, { query: { sku: { $in: skus } } }) : [];
  const isTheirs = (sku, storeId) => {
    const inStore = sellers.filter((p) => p.sku === sku && (!p.store_id || p.store_id === storeId));
    return inStore.length > 0 && inStore.every(own);
  };
  const since = new Date(Date.now() - REPORT_DAYS * 86400000).toISOString().slice(0, 19);
  const txns = skus.length
    ? await listAll(svc.Transaction, {
        query: {
          'items.sku': { $in: skus },
          training_mode: { $ne: true },
          $or: [{ sale_date: { $gte: since } }, { created_date: { $gte: since } }],
        },
      })
    : [];

  const byItem = new Map(skus.map((sku) => [sku, { sku, name: products.find((p) => p.sku === sku).name, units_sold: 0, sales: 0, units_returned: 0 }]));
  const totals = { sales: 0, units_sold: 0, orders: 0, units_returned: 0, returns: 0, products: products.length };
  const recent = [];
  for (const t of txns) {
    if (t.status === 'voided' || whenOf(t) < since) continue;
    // Only the company's own lines are ever read out of a sale.
    const lines = (t.items || []).filter((i) => isTheirs(i.sku, t.store_id || ''));
    if (!lines.length) continue;
    const returned = isReturn(t);
    let amount = 0;
    for (const line of lines) {
      const qty = Number(line.qty || 0);
      const total = Number(line.total || 0);
      const item = byItem.get(line.sku);
      amount += total;
      if (returned) { item.units_returned += qty; totals.units_returned += qty; totals.returns += total; }
      else { item.units_sold += qty; item.sales += total; totals.units_sold += qty; totals.sales += total; }
    }
    if (returned) continue;
    totals.orders += 1;
    recent.push({ when: `${whenOf(t)}Z`, lines: lines.map((l) => `${l.qty} x ${l.name || l.sku}`).join(', '), amount: money(amount) });
  }

  return {
    days: REPORT_DAYS,
    totals: { ...totals, sales: money(totals.sales), returns: money(totals.returns) },
    items: [...byItem.values()].map((i) => ({ ...i, sales: money(i.sales) })).sort((a, b) => b.sales - a.sales),
    products: products
      .map((p) => ({ sku: p.sku, name: p.name, store_id: p.store_id || '', price: p.price, stock_qty: p.stock_qty || 0, status: p.status || 'active', recalled: !!p.recalled }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name))),
    recent: recent.sort((a, b) => b.when.localeCompare(a.when)).slice(0, RECENT_ROWS),
  };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    // The portal runs on a store computer that is already signed in to the app.
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return bad('Unauthorized', 401);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const svc = base44.asServiceRole.entities;

    if (action === 'sign_in') {
      // Same lockout as every other ID and PIN prompt. Only an active vendor passes.
      const result = await throttledPinCheck(base44, user.id, { operator_id: body.operator_id, pin: body.pin }, { vendorPortal: true });
      if (!result.ok) { await slow(); return refused(result.locked ? result.error : 'Invalid Vendor ID or PIN'); }
      const vendor = await vendorFor(svc, result.operator.operator_id);
      if (!vendor) return refused('This vendor is not linked to an active vendor company. Ask the store to check the Company ID.');
      const token = await openSession(svc.VendorSession, vendor.op.operator_id, SESSION_HOURS, { company_id: vendor.company.company_id });
      return Response.json({ ok: true, token, vendor: publicVendor(vendor), report: await reportFor(svc, vendor.company) });
    }

    // Everything below acts for the vendor the session was opened by.
    const session = await findSession(svc.VendorSession, body.token);
    if (!session) return expired(ENDED);

    if (action === 'sign_out') {
      await svc.VendorSession.delete(session.id);
      return Response.json({ ok: true });
    }

    if (hasEnded(session)) return expired(ENDED);
    // Re-read each time: a vendor made inactive, or moved to another company, is out.
    const vendor = await vendorFor(svc, session.operator_id);
    if (!vendor || vendor.company.company_id !== session.company_id) return expired(ENDED);

    if (action === 'dashboard') {
      return Response.json({ ok: true, vendor: publicVendor(vendor), report: await reportFor(svc, vendor.company) });
    }

    return bad('Unknown action');
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}