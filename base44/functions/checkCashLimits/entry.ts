import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Raises a cash-limit alert for a cash audit. Everything is read from the stored
// audit, register and operator records: the request only names which audit to check,
// so a caller cannot attribute an alert to another operator or invent a count.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await req.json().catch(() => ({}));
    const auditId = String(payload?.event?.entity_id || payload?.audit_id || '').trim();
    if (!auditId) return Response.json({ error: 'No audit ID provided' }, { status: 400 });

    const svc = base44.asServiceRole.entities;
    const audit = await svc.CashAudit.get(auditId).catch(() => null);
    if (!audit) return Response.json({ error: 'Audit not found' }, { status: 404 });
    if (user.role !== 'admin' && audit.created_by_id !== user.id) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [registers, operators, existing] = await Promise.all([
      svc.Register.filter({ register_id: audit.register_id }),
      svc.Operator.filter({ operator_id: audit.operator_id }),
      svc.CashLimitAlert.filter({ audit_id: auditId }),
    ]);
    const register = registers[0];
    const operator = operators[0];
    if (!register) return Response.json({ error: 'Register not found' }, { status: 404 });
    if (!operator) return Response.json({ error: 'Operator not recognized' }, { status: 400 });
    if (existing.length) return Response.json({ success: true, message: 'Alert already raised for this audit' });

    const cashLimit = register.cash_limit || 5000;
    const counted = Number(audit.total_counted || 0);
    if (counted <= cashLimit) return Response.json({ success: true, message: 'No alert needed - within limit' });

    const excessAmount = counted - cashLimit;
    const registerName = register.name || register.register_id;
    await svc.CashLimitAlert.create({
      register_id: register.register_id,
      register_name: registerName,
      operator_id: operator.operator_id,
      operator_name: operator.full_name,
      cash_limit: cashLimit,
      actual_cash: counted,
      excess_amount: excessAmount,
      triggered_at: new Date().toISOString(),
      audit_required: true,
      audit_completed: false,
      audit_id: auditId,
      status: 'active',
    });
    await svc.RegisterLog.create({
      event_type: 'register_change',
      operator_id: operator.operator_id,
      operator_name: operator.full_name,
      operator_role: operator.role,
      register_id: register.register_id,
      register_name: registerName,
      detail: `Cash limit exceeded: $${counted.toFixed(2)} > $${cashLimit} limit. Excess: $${excessAmount.toFixed(2)}`,
    });

    return Response.json({ success: true, message: `Cash limit alert created for ${registerName}`, excessAmount });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}