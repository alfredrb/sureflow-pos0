import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/authz.ts';
import { listAll } from '../../shared/listAll.ts';
import { mirrorOperatorScope } from '../../shared/adminScope.ts';

// Brings everyone holding a job code in line with what the code gives: the POS role,
// admin role and POS access on their Operator record, and the admin scope on their login
// account. What the code gives is read from the saved JobCode record, never from the
// request, and only an admin account may run it. Operator records are written only where
// they differ, so it is safe to run again after a failure.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if (gate.error) return gate.error;

    const body = await req.json().catch(() => ({}));
    const code = String(body.code || '').trim();
    if (!code) return Response.json({ error: 'code is required' }, { status: 400 });

    const svc = base44.asServiceRole.entities;
    const [jobCode] = await svc.JobCode.filter({ code });
    if (!jobCode) return Response.json({ error: 'Job code not found' }, { status: 404 });

    const grant = { role: jobCode.pos_role, admin_role: jobCode.admin_role, pos_access: jobCode.pos_access !== false };
    const holders = await listAll(svc.Operator, { query: { job_code: code } });
    const behind = holders.filter((o) => o.role !== grant.role || o.admin_role !== grant.admin_role || (o.pos_access !== false) !== grant.pos_access);
    for (let i = 0; i < behind.length; i += 500) {
      await svc.Operator.bulkUpdate(behind.slice(i, i + 500).map((o) => ({ id: o.id, ...grant })));
    }

    // Every holder with an email has their login account brought in line, not only the
    // ones just changed, so running this again repairs an account an earlier run missed.
    const withEmail = holders.filter((o) => o.email);
    let accounts = 0;
    let failed = 0;
    for (let i = 0; i < withEmail.length; i += 6) {
      const results = await Promise.allSettled(withEmail.slice(i, i + 6).map((o) => mirrorOperatorScope(svc, { ...o, ...grant })));
      for (const r of results) {
        if (r.status === 'rejected') failed += 1;
        else if (r.value.mirrored) accounts += 1;
      }
    }

    return Response.json({ holders: holders.length, operators: behind.length, accounts, failed });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}