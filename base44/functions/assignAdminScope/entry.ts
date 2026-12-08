import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Copies an operator's admin scope (admin role, home store, serviced stores) onto the
// login account with the same email. Those account fields are locked, so this is the
// only path that writes them. The values come from the saved Operator record, never
// from the request, and only an admin who is not store-scoped may run it.
const LEGACY_ROLE_MAP = {
  manager: 'store_manager', csm: 'csm', technician: 'technician',
  loss_prevention: 'lp', vendor: 'vendor', cashier: 'none',
};
const STORE_SCOPED = ['store_manager', 'csm', 'lp', 'technician', 'vendor'];

function resolveAdminRole(op) {
  if (op.admin_role) return op.admin_role;
  return LEGACY_ROLE_MAP[op.role] || 'none';
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin' || STORE_SCOPED.includes(user.admin_role)) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const operatorId = String(body.operator_id || '').trim();
    if (!operatorId) return Response.json({ error: 'operator_id is required' }, { status: 400 });

    const svc = base44.asServiceRole.entities;
    const ops = await svc.Operator.filter({ operator_id: operatorId });
    const email = String(body.email || '').trim().toLowerCase();
    const op = ops.find((o) => String(o.email || '').toLowerCase() === email) || ops[0];
    if (!op) return Response.json({ error: 'Operator not found' }, { status: 404 });
    if (!op.email) return Response.json({ mirrored: false, reason: 'no_email' });

    const users = await svc.User.filter({ email: op.email });
    if (!users.length) return Response.json({ mirrored: false, reason: 'no_account' });

    await svc.User.update(users[0].id, {
      admin_role: resolveAdminRole(op),
      home_store_id: op.home_store_id || '',
      serviced_store_ids: op.serviced_store_ids || [],
    });
    return Response.json({ mirrored: true, email: op.email });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}