import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { mirrorOperatorScope } from '../../shared/adminScope.ts';

// Copies an operator's admin scope (admin role, home store, serviced stores) onto the
// login account with the same email. Those account fields are locked, so server code is
// the only path that writes them. The values come from the saved Operator record, never
// from the request, and only an admin account may run it (the same accounts that
// already manage operators and users).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const operatorId = String(body.operator_id || '').trim();
    if (!operatorId) return Response.json({ error: 'operator_id is required' }, { status: 400 });

    const svc = base44.asServiceRole.entities;
    const ops = await svc.Operator.filter({ operator_id: operatorId });
    const email = String(body.email || '').trim().toLowerCase();
    const op = ops.find((o) => String(o.email || '').toLowerCase() === email) || ops[0];
    if (!op) return Response.json({ error: 'Operator not found' }, { status: 404 });

    return Response.json(await mirrorOperatorScope(svc, op));
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}