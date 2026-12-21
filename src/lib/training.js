import moment from "moment";
import { base44 } from "@/api/base44Client";
import { storeToday } from "@/lib/storeDate";

// Shared pieces of the training platform: the associate's session, the calls to the
// training server function, and the assignment rules the admin page reports on.

const SESSION_KEY = "training_session";

// The roles a course can be assigned to. Vendor is left out: vendors do not sign in here, so
// they could never complete a course.
export const POS_ROLES = ["cashier", "csm", "manager", "technician", "loss_prevention"];
export const POS_ROLE_LABELS = {
  cashier: "Cashier", csm: "CSM", manager: "Manager",
  technician: "Technician", loss_prevention: "Loss Prevention", vendor: "Vendor",
};

export function loadTrainingSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}
export function clearTrainingSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function trainingApi(action, payload = {}) {
  const res = await base44.functions.invoke("trainingPortal", { action, ...payload });
  return res.data || {};
}

// Operator ID + PIN are checked on the server; only the session code is kept here.
export async function trainingSignIn(operatorId, pin) {
  const data = await trainingApi("sign_in", { operator_id: String(operatorId || "").trim(), pin: String(pin || "").trim() });
  if (data.ok) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: data.token, operator: data.operator }));
  return data;
}

// Register sign-on check, proven with the credentials the operator just signed on with.
// Never throws: a failed check must not keep a cashier out of the register.
export async function fetchDueTraining(operatorId, pin) {
  try {
    return (await trainingApi("due", { operator_id: operatorId, pin })).courses || [];
  } catch {
    return [];
  }
}

// A supervisor's decision at sign-on. The server verifies their ID + PIN and records it.
export async function decideOverdueTraining({ operatorId, supervisorId, supervisorPin, decision, registerId }) {
  return trainingApi("decide", {
    operator_id: operatorId, supervisor_id: String(supervisorId || "").trim(),
    supervisor_pin: String(supervisorPin || "").trim(), decision, register_id: registerId || "",
  });
}

// Overdue starts the day after the due date, on the store's own calendar.
export const isOverdue = (dueDate, today = storeToday()) => !!dueDate && dueDate < today;
export const formatDue = (date) => (date ? moment(date).format("MMM D, YYYY") : "No due date");
export const formatWhen = (iso) => (iso ? moment(iso).format("MMM D, YYYY h:mm A") : "Not yet");
// Finished, but after the due date.
export const isLate = (row) =>
  !!row.completedAt && !!row.course.due_date && moment(row.completedAt).format("YYYY-MM-DD") > row.course.due_date;

// Where one of the associate's own courses stands.
export const courseStatus = (course) =>
  course.completed_at ? "completed" : isOverdue(course.due_date) ? "overdue" : "due";

// Mirrors the server rule: a role assignment reaches the course's own store (every
// store when it has none); a named associate is assigned wherever they work.
export const isAssigned = (course, op) =>
  (course.assigned_operator_ids || []).includes(op.operator_id) ||
  ((course.assigned_roles || []).includes(op.role) && (!course.store_id || course.store_id === op.store_id));

// One row per published course and assigned active associate, with where they stand.
export function buildAssignments(courses, operators, completions, today = storeToday()) {
  const doneAt = new Map(completions.map((c) => [`${c.course_id}|${c.operator_id}`, c.completed_at]));
  const active = operators.filter((o) => o.status === "active");
  return courses.filter((c) => c.status === "published").flatMap((course) =>
    active.filter((op) => isAssigned(course, op)).map((operator) => {
      const completedAt = doneAt.get(`${course.id}|${operator.operator_id}`) || "";
      const status = completedAt ? "completed" : isOverdue(course.due_date, today) ? "overdue" : "due";
      return { course, operator, completedAt, status };
    })
  );
}

const STATUS_ORDER = { overdue: 0, due: 1, completed: 2 };
export const byUrgency = (a, b) =>
  STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || String(a.course.due_date).localeCompare(String(b.course.due_date));

export const countByStatus = (rows) => ({
  total: rows.length,
  completed: rows.filter((r) => r.status === "completed").length,
  due: rows.filter((r) => r.status === "due").length,
  overdue: rows.filter((r) => r.status === "overdue").length,
});

// Who a course reaches, in words, for tables and the audit trail.
export function assignmentSummary(course) {
  const roles = (course.assigned_roles || []).map((r) => POS_ROLE_LABELS[r] || r);
  const people = (course.assigned_operator_ids || []).length;
  const parts = [];
  if (roles.length) parts.push(roles.join(", "));
  if (people) parts.push(`${people} selected associate${people === 1 ? "" : "s"}`);
  return parts.join(" + ") || "Nobody yet";
}

// Only http(s) links are ever rendered as a lesson link.
export const safeLink = (url) => (/^https?:\/\//i.test(String(url || "").trim()) ? String(url).trim() : "");