// Shared by the areas that open their own short session from an Operator ID and PIN:
// the Training Center and the Vendor Portal.
export const bad = (error, status = 400) => Response.json({ error }, { status });
export const refused = (error, extra = {}) => Response.json({ ok: false, error, ...extra });
export const expired = (message) => refused(message, { expired: true });
export const slow = () => new Promise((r) => setTimeout(r, 400)); // slows guessing

// One session per operator, and expired ones are cleared as people sign in.
export async function openSession(entity, operatorId, hours, extra = {}) {
  const now = Date.now();
  await entity.deleteMany({
    $or: [{ operator_id: operatorId }, { expires_at: { $lt: new Date(now).toISOString() } }],
  });
  const token = crypto.randomUUID() + crypto.randomUUID();
  await entity.create({
    token, operator_id: operatorId, ...extra, expires_at: new Date(now + hours * 3600000).toISOString(),
  });
  return token;
}

// The session a code belongs to, matched exactly, or null.
export async function findSession(entity, value) {
  const token = String(value || '').trim();
  if (!token) return null;
  const session = (await entity.filter({ token }))[0];
  return session && session.token === token ? session : null;
}

export const hasEnded = (session) => new Date(session.expires_at).getTime() < Date.now();