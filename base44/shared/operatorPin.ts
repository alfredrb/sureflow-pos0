// Server-side operator PIN verification. PINs never leave the server: callers get
// back the operator record with the pin stripped, or a reason it was refused.

const roleLabel = (roles) => {
  if (!roles || !roles.length) return "Operator";
  return roles.map((r) => (r === "csm" ? "CSM" : r.charAt(0).toUpperCase() + r.slice(1))).join(" / ");
};

export function stripPin(op) {
  if (!op) return op;
  const { pin, ...rest } = op;
  return rest;
}

// `options` is set by server code only, never read from a request, so a lane cannot
// ask for the POS-access rule to be skipped. The training sign-in passes it because
// training is not the register: an associate with no POS access still has courses.
// vendorPortal is passed by the Vendor Portal's own sign-in only: it is the one place a
// vendor's ID and PIN are accepted, and nobody but an active vendor is accepted there.
export async function checkOperatorPin(base44, { operator_id, pin, roles, require_active }, { ignorePosAccess = false, vendorPortal = false } = {}) {
  const id = String(operator_id || "").trim();
  const p = String(pin || "").trim();
  const roleList = Array.isArray(roles) && roles.length ? roles : null;
  if (!p) return { ok: false, error: "Enter Operator ID and PIN" };
  // PIN-only lookups (legacy manager prompts) are only allowed for a role-restricted check.
  if (!id && !roleList) return { ok: false, error: "Enter Operator ID and PIN" };

  const query = id ? { operator_id: id, pin: p } : { pin: p, role: { $in: roleList } };
  const found = await base44.asServiceRole.entities.Operator.filter(query);
  // Vendors are outside parties and sign in to the Vendor Portal only: an operator with
  // the Vendor POS role or the Vendor admin role is refused at every other prompt,
  // whatever their status or POS access says. A PIN-only prompt passes over them, so an
  // associate who shares a vendor's PIN is still found.
  const isVendor = (o) => o.role === "vendor" || o.admin_role === "vendor";
  const ops = id ? found : found.filter((o) => !isVendor(o));
  const op = id ? ops[0] : ops.find((o) => o.status === "active") || ops[0];
  const denied = roleList ? `Invalid credentials — ${roleLabel(roleList)} required` : "Invalid Operator ID or PIN";
  if (!op) return { ok: false, error: denied };
  if (vendorPortal) {
    if (!id || op.role !== "vendor" || op.status !== "active") return { ok: false, error: "Invalid Vendor ID or PIN" };
    return { ok: true, operator: stripPin(op) };
  }
  if (isVendor(op)) return { ok: false, error: "Vendor operators cannot sign in" };
  if (require_active && op.status !== "active") return { ok: false, error: "This operator is not active" };
  if (roleList && !roleList.includes(op.role)) return { ok: false, error: denied };
  if (!ignorePosAccess && op.pos_access === false) return { ok: false, error: "This operator's POS access is disabled" };
  return { ok: true, operator: stripPin(op) };
}

// Online guessing limits. Failures are counted per operator ID (5 in 10 minutes locks
// that ID for 5 minutes), per signed-in account (a lane account is shared by a whole
// store, so its limit is looser) and, tightest of all, for PIN-only prompts where no
// operator ID narrows the search.
const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = {
  op: { max: 5, lockMinutes: 5 },
  user: { max: 30, lockMinutes: 2 },
  pinonly: { max: 10, lockMinutes: 10 },
};

export async function throttledPinCheck(base44, userId, args, options = {}) {
  const input = args || {};
  const id = String(input.operator_id || "").trim();
  if (!String(input.pin || "").trim()) return checkOperatorPin(base44, input, options);

  const db = base44.asServiceRole.entities.PinAttempt;
  const buckets = [
    [`user:${userId}`, LIMITS.user],
    id ? [`op:${id}`, LIMITS.op] : [`pinonly:${userId}`, LIMITS.pinonly],
  ];
  const now = Date.now();
  const rows = await Promise.all(buckets.map(([key]) => db.filter({ key }).then((r) => r[0] || null)));
  for (const row of rows) {
    const until = row?.locked_until ? new Date(row.locked_until).getTime() : 0;
    if (until > now) {
      return { ok: false, locked: true, error: `Too many failed attempts. Try again in ${Math.ceil((until - now) / 60000)} minute(s).` };
    }
  }

  const result = await checkOperatorPin(base44, input, options);
  await Promise.all(buckets.map(async ([key, limit], i) => {
    const row = rows[i];
    if (result.ok) {
      // Only the operator's own counter clears on success, so a valid sign-on cannot
      // be interleaved to reset the account-wide count.
      if (key.startsWith("op:") && row) await db.delete(row.id);
      return;
    }
    const fresh = !row || now - new Date(row.window_start).getTime() > WINDOW_MS;
    const failures = fresh ? 1 : (row.failures || 0) + 1;
    const patch = {
      key,
      failures,
      window_start: fresh ? new Date(now).toISOString() : row.window_start,
      locked_until: failures >= limit.max ? new Date(now + limit.lockMinutes * 60000).toISOString() : "",
    };
    if (row) await db.update(row.id, patch);
    else await db.create(patch);
  }));
  return result;
}