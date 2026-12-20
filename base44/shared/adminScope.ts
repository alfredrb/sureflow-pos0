// Copies an operator's admin scope (admin role, home store, serviced stores) onto the
// login account with the same email. Row-level security reads that copy, and the account
// fields are locked, so server code calling this is the only path that writes them.
// The caller hands in an Operator record it has read from the database, never values
// taken from a request.
const LEGACY_ROLE_MAP = {
  manager: 'store_manager', csm: 'csm', technician: 'technician',
  loss_prevention: 'lp', vendor: 'vendor', cashier: 'none',
};

export async function mirrorOperatorScope(svc, op) {
  if (!op.email) return { mirrored: false, reason: 'no_email' };
  const users = await svc.User.filter({ email: op.email });
  if (!users.length) return { mirrored: false, reason: 'no_account' };
  await svc.User.update(users[0].id, {
    // An operator with no admin role set gets the one that goes with their POS role.
    admin_role: op.admin_role || LEGACY_ROLE_MAP[op.role] || 'none',
    home_store_id: op.home_store_id || '',
    serviced_store_ids: op.serviced_store_ids || [],
  });
  return { mirrored: true, email: op.email };
}