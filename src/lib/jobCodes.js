import { base44, invalidateEntity } from "@/api/data";

// A job code is what a person is hired into. It carries the POS role and the admin role
// for that job, so nobody is handed access by hand.
export const POS_ROLE_LABELS = {
  cashier: "Cashier",
  csm: "CSM",
  manager: "Manager",
  technician: "Technician",
  loss_prevention: "Loss Prevention",
};

export const JOB_ADMIN_ROLES = ["none", "store_manager", "csm", "lp", "technician", "hq_admin"];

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

// Brings every operator holding a job code, and their login account, in line with what
// the code gives. The server does it from the saved job code.
// Returns { holders, operators, accounts, failed }.
export async function applyJobCodeToHolders(code) {
  const res = await base44.functions.invoke("applyJobCode", { code });
  invalidateEntity("Operator");
  return res.data;
}