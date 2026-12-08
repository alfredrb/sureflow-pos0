// Gate for admin-only endpoints: scheduled jobs, maintenance and ops actions.
// A scheduled workflow calls its function as the workflow's creator (an app admin),
// so the same check covers the schedule and a manual run, and refuses anyone who
// reaches the public function URL without an admin session.
export async function requireAdmin(base44) {
  const user = await base44.auth.me().catch(() => null);
  if (!user) return { error: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (user.role !== 'admin') return { error: Response.json({ error: 'Forbidden' }, { status: 403 }) };
  return { user };
}