import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { throttledPinCheck } from '../../shared/operatorPin.ts';
import { listAll } from '../../shared/listAll.ts';

// The check a lane runs before it gives the associate discount. The associate proves
// who they are with their own Operator ID and PIN, and the server answers whether they
// qualify, at what rate, and how much of the month's limit they have left. Nothing is
// written here: a sale carries the discount it gave, and the limit is counted from
// those sales, so a void or a return gives the allowance back.
const DAY = 86400000;
const refuse = (error) => Response.json({ ok: false, error });
const bad = (error, status = 400) => Response.json({ error }, { status });

// The PIN check's refusals, in words that fit this prompt.
const REFUSALS = {
  'Vendor operators cannot sign in': 'Vendors do not get the associate discount.',
  'This operator is not active': 'This associate is not active, so the discount does not apply.',
};

// A lane counts months on its own calendar, which runs hours apart from the server's.
// Its month is used when a clock within 14 hours of the server's could be showing it.
function laneMonth(value) {
  const now = Date.now();
  const possible = [0, -14, 14].map((hours) => new Date(now + hours * 3600000).toISOString().slice(0, 7));
  return possible.includes(String(value || '')) ? String(value) : possible[0];
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return bad('Unauthorized', 401);
    const body = await req.json().catch(() => ({}));
    if (body.action !== 'verify') return bad('Unknown action');
    const associateId = String(body.operator_id || '').trim();
    const cashierId = String(body.cashier_id || '').trim();
    if (!cashierId) return bad('cashier_id is required');
    if (!associateId || !String(body.pin || '').trim()) return refuse("Enter the associate's Operator ID and PIN.");
    const db = base44.asServiceRole.entities;

    const policy = (await db.AssociateDiscountPolicy.list('created_date', 1))[0] || null;
    const rate = Number(policy?.rate) || 0;
    if (!policy || policy.enabled !== true || !(rate > 0 && rate < 100)) return refuse('The associate discount is not switched on.');

    // Who is ringing the sale. Nobody rings their own discount.
    const cashiers = await db.Operator.filter({ operator_id: cashierId });
    if (!cashiers.some((o) => o.status === 'active')) return bad('Operator not recognized', 403);
    if (associateId.toLowerCase() === cashierId.toLowerCase()) {
      return refuse('You cannot ring your own associate discount. Another associate has to ring this sale.');
    }

    // The associate's own ID and PIN. An associate with no register access is still an
    // employee, so POS access is not asked for. Vendors and inactive operators are refused.
    const check = await throttledPinCheck(base44, user.id, { operator_id: associateId, pin: body.pin, require_active: true }, { ignorePosAccess: true });
    if (!check.ok) {
      await new Promise((r) => setTimeout(r, 400)); // slows guessing
      return refuse(REFUSALS[check.error] || check.error);
    }
    const associate = check.operator;

    // Leave and termination switch the operator off, which is refused above. An employee
    // profile that says otherwise is refused here as well.
    const employee = (await db.Employee.filter({ operator_id: associate.operator_id }))[0] || null;
    if (employee && employee.status !== 'active') return refuse('This associate is not an active employee, so the discount does not apply.');
    const waitingDays = Math.max(0, Math.round(Number(policy.waiting_days) || 0));
    if (waitingDays > 0) {
      const hired = new Date(`${String(employee?.hire_date || '').slice(0, 10)}T00:00:00Z`).getTime();
      if (!Number.isFinite(hired)) return refuse('No hire date is on file for this associate, so the waiting period cannot be checked.');
      const from = hired + waitingDays * DAY;
      if (Date.now() < from) {
        return refuse(`The associate discount starts ${waitingDays} days after hire. This associate qualifies from ${new Date(from).toISOString().slice(0, 10)}.`);
      }
    }

    // What is left of the month's limit, counted from the records that carry the discount.
    const month = laneMonth(body.month);
    const cap = Math.max(0, Number(policy.monthly_cap) || 0);
    let remaining = null;
    if (cap > 0) {
      const records = await listAll(db.Transaction, { query: { associate_operator_id: associate.operator_id, associate_discount_month: month } });
      const used = records.filter((t) => t.status !== 'voided').reduce((s, t) => s + (Number(t.associate_discount_amount) || 0), 0);
      remaining = Math.max(0, Math.round((cap - used) * 100) / 100);
      if (!(remaining > 0)) return refuse(`This associate has used this month's limit of $${cap.toFixed(2)}.`);
    }

    return Response.json({
      ok: true,
      associate: { operator_id: associate.operator_id, full_name: associate.full_name },
      rate, cap, remaining, month,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}