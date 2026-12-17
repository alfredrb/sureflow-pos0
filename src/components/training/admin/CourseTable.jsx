import React from "react";
import { Archive, ArchiveRestore, BookOpen, Pencil } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { assignmentSummary, formatDue } from "@/lib/training";

const STATUS = {
  published: { label: "Published", cls: "bg-success/10 text-success" },
  draft: { label: "Draft", cls: "bg-muted text-muted-foreground" },
  archived: { label: "Archived", cls: "bg-warning/10 text-warning" },
};

// Every course in view, with who it reaches and how far along its associates are.
export default function CourseTable({ courses, stats, canEdit, onOpen, onEdit, onSetStatus }) {
  if (!courses.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
        <BookOpen className="mx-auto mb-2 h-8 w-8" />
        No courses yet. Create one to assign training.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead>
            <TableHead>Assigned to</TableHead><TableHead>Progress</TableHead><TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {courses.map((c) => {
            const s = stats[c.id] || { total: 0, completed: 0, overdue: 0 };
            const meta = STATUS[c.status] || STATUS.draft;
            return (
              <TableRow key={c.id}>
                <TableCell>
                  <button onClick={() => onOpen(c)} className="text-left font-medium text-brand hover:underline">{c.title}</button>
                  <p className="text-xs text-muted-foreground">
                    {c.store_id ? `Store ${c.store_id}` : "All stores"} · {(c.lessons || []).length} lesson(s)
                  </p>
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatDue(c.due_date)}</TableCell>
                <TableCell><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${meta.cls}`}>{meta.label}</span></TableCell>
                <TableCell>{assignmentSummary(c)}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {c.status === "published" ? (
                    <>{s.completed} of {s.total} complete{s.overdue > 0 && <span className="ml-2 font-semibold text-critical">{s.overdue} overdue</span>}</>
                  ) : <span className="text-muted-foreground">Not assigned</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {canEdit(c) ? (
                    <>
                      <Button variant="ghost" size="icon" aria-label="Edit course" title="Edit" onClick={() => onEdit(c)}><Pencil /></Button>
                      {c.status === "archived" ? (
                        <Button variant="ghost" size="icon" aria-label="Restore as draft" title="Restore as draft" onClick={() => onSetStatus(c, "draft")}><ArchiveRestore /></Button>
                      ) : (
                        <Button variant="ghost" size="icon" aria-label="Archive course" title="Archive" onClick={() => onSetStatus(c, "archived")}><Archive /></Button>
                      )}
                    </>
                  ) : <span className="text-xs text-muted-foreground">Managed by HQ</span>}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}