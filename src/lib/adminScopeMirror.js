import { base44 } from "@/api/data";

// Row-level security can only evaluate the signed-in login account, never the POS
// Operator record held in the admin session. So whenever an operator's admin scope is
// edited, the same three values are copied onto their login account (matched on email) —
// that copy is what the database rules actually read.
// The account fields are locked, so the copy is made on the server (assignAdminScope),
// which reads the saved Operator record and checks the caller may assign scope.
// No email or no matching account = nothing to mirror; the Operator record is still the
// source of truth for the admin panel's own navigation gating.
export async function mirrorAdminScopeToUser(operator) {
  if (!operator?.email) return { mirrored: false, reason: "no_email" };
  const res = await base44.functions.invoke("assignAdminScope", {
    operator_id: operator.operator_id,
    email: operator.email,
  });
  return res.data;
}