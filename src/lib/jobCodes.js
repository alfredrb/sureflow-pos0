import { base44 } from "@/api/data";
import { listAll } from "@/lib/listAll";
import { mirrorAdminScopeToUser } from "@/lib/adminScopeMirror";

// A job code is what a person is hired into. It carries the register role and the admin
// panel access for that job, so nobody is handed access by hand.
export const POS_ROLE_LABELS = {
  cashier: "Cashier",
  csm: "CSM",
  manager: "Manager",
  technician: "Technician",
  loss_prevention: "Loss Prevention",
};

export const JOB_ADMIN_ROLES = ["none", "store_manager", "csm", "lp", "technician", "hq_admin"];

// The job code fields that decide what a holder can do.
export const GRANT_FIELDS = ["pos_role", "admin_role", "pos_access"];

// The operator fields a job code sets.
export function jobCodeGrant(jobCode) {
  return {
    job_code: jobCode.code,
    role: jobCode.pos_role,
    admin_role: jobCode.admin_role,
    pos_access: jobCode.pos_access !== false,
  };
}

// Only HQ hires into a job that reaches every store.
export function canAssignJobCode(access, jobCode) {
  return access?.role === "hq_admin" || jobCode.admin_role !== "hq_admin";
}

// Rewrites the roles of every operator holding a job code after HQ changes what the code
// gives, and copies the new access onto their login accounts. Returns how many it changed.
export async function applyJobCodeToHolders(jobCode) {
  const holders = await listAll(base44.entities.Operator, { query: { job_code: jobCode.code } });
  const grant = jobCodeGrant(jobCode);
  for (let i = 0; i < holders.length; i += 500) {
    await base44.entities.Operator.bulkUpdate(holders.slice(i, i + 500).map((o) => ({ id: o.id, ...grant })));
  }
  for (let i = 0; i < holders.length; i += 5) {
    await Promise.allSettled(holders.slice(i, i + 5).map((o) => mirrorAdminScopeToUser(o)));
  }
  return holders.length;
}