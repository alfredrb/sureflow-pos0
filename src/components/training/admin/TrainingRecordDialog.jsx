import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import TrainingStatusBadge from "@/components/training/TrainingStatusBadge";
import { POS_ROLE_LABELS, assignmentSummary, byUrgency, countByStatus, formatDue, formatWhen, isLate } from "@/lib/training";

const emptyText = (isCourse, subject) => {
  if (!isCourse) return "No courses are assigned to this associate.";
  return subject.status === "published"
    ? "No active associates are assigned to this course."
    : "This course is not published, so it is not assigned to anyone.";
};

// One record opened for follow-up: a course with everyone assigned to it, or an
// associate with every course assigned to them.
export default function TrainingRecordDialog({ record, rows, onClose }) {
  const subject = record?.course || record?.operator;
  if (!subject) return null;
  const isCourse = record.kind === "course";
  const list = rows
    .filter((r) => (isCourse ? r.course.id === subject.id : r.operator.operator_id === subject.operator_id))
    .sort(byUrgency);
  const counts = countByStatus(list);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isCourse ? subject.title : subject.full_name}</DialogTitle>
          <DialogDescription>
            {isCourse
              ? `Due ${formatDue(subject.due_date)} · ${(subject.lessons || []).length} lesson(s) · Assigned to ${assignmentSummary(subject)}`
              : `Operator ${subject.operator_id} · ${POS_ROLE_LABELS[subject.role] || subject.role}${subject.store_id ? ` · Store ${subject.store_id}` : ""}`}
          </DialogDescription>
        </DialogHeader>
        {isCourse && subject.description && <p className="text-sm">{subject.description}</p>}
        <p className="text-sm font-medium">
          {counts.completed} of {counts.total} complete
          {counts.overdue > 0 && <span className="ml-2 text-critical">{counts.overdue} overdue</span>}
        </p>
        {list.length === 0 ? (
          <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{emptyText(isCourse, subject)}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{isCourse ? "Associate" : "Course"}</TableHead><TableHead>Due</TableHead>
                <TableHead>Status</TableHead><TableHead>Completed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((r) => (
                <TableRow key={`${r.course.id}|${r.operator.operator_id}`}>
                  <TableCell>
                    <p className="font-medium">{isCourse ? r.operator.full_name : r.course.title}</p>
                    {isCourse && <p className="font-mono text-xs text-muted-foreground">{r.operator.operator_id} · {POS_ROLE_LABELS[r.operator.role] || r.operator.role}</p>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDue(r.course.due_date)}</TableCell>
                  <TableCell><TrainingStatusBadge status={r.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatWhen(r.completedAt)}{isLate(r) && <span className="ml-2 font-semibold text-warning">Late</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
}