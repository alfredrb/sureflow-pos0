import { diffChanges } from "@/lib/auditLogger";

const same = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
const lessonKey = (lessons) => (lessons || []).map((l) => [l.title || "", l.body || "", l.link_url || ""]);
const who = (c) =>
  `Roles: ${(c.assigned_roles || []).join(", ") || "none"}. Associates: ${(c.assigned_operator_ids || []).join(", ") || "none"}`;

// Field-level before/after for a course edit, in words an auditor can read. Lesson text
// is summarised as a count: the trail records that content changed, not the content.
export function courseChanges(before, after) {
  const changes = diffChanges(before, after, ["title", "description", "due_date", "status"]);
  if (!same(before.assigned_roles, after.assigned_roles) || !same(before.assigned_operator_ids, after.assigned_operator_ids)) {
    changes.push({ field: "assigned to", from: who(before), to: who(after) });
  }
  if (!same(lessonKey(before.lessons), lessonKey(after.lessons))) {
    const was = (before.lessons || []).length;
    const now = (after.lessons || []).length;
    changes.push({ field: "lessons", from: `${was} lesson(s)`, to: `${now} lesson(s)${was === now ? ", content edited" : ""}` });
  }
  return changes;
}