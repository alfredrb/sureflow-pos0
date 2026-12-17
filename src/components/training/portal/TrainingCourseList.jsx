import React from "react";
import { BookOpen, ChevronRight, CircleCheckBig } from "lucide-react";
import TrainingStatusBadge from "@/components/training/TrainingStatusBadge";
import { courseStatus, formatDue } from "@/lib/training";

const ORDER = { overdue: 0, due: 1, completed: 2 };

function CourseCard({ course, onOpen }) {
  const status = courseStatus(course);
  const lessons = (course.lessons || []).length;
  return (
    <button onClick={() => onOpen(course.id)}
      className="flex w-full items-center gap-4 rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:bg-accent">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
        <BookOpen className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-heading font-semibold">{course.title}</p>
          <TrainingStatusBadge status={status} />
        </div>
        {course.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>}
        <p className="mt-1 text-xs text-muted-foreground">
          Due {formatDue(course.due_date)} · {lessons} lesson{lessons === 1 ? "" : "s"}
          {course.completed_at ? ` · Completed ${formatDue(course.completed_at)}` : ""}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
    </button>
  );
}

// The associate's assigned courses: what is still waiting first, then what is done.
export default function TrainingCourseList({ courses, onOpen }) {
  const sorted = [...courses].sort((a, b) =>
    ORDER[courseStatus(a)] - ORDER[courseStatus(b)] || String(a.due_date).localeCompare(String(b.due_date)));
  const waiting = sorted.filter((c) => !c.completed_at);
  const done = sorted.filter((c) => c.completed_at);

  if (!courses.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <CircleCheckBig className="mx-auto mb-2 h-8 w-8 text-success" />
        <p className="font-heading font-semibold">No training assigned</p>
        <p className="mt-1 text-sm text-muted-foreground">Courses assigned to you will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">To complete ({waiting.length})</h2>
        {waiting.length === 0 && (
          <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">You are all caught up.</p>
        )}
        {waiting.map((c) => <CourseCard key={c.id} course={c} onOpen={onOpen} />)}
      </section>
      {done.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">Completed ({done.length})</h2>
          {done.map((c) => <CourseCard key={c.id} course={c} onOpen={onOpen} />)}
        </section>
      )}
    </div>
  );
}