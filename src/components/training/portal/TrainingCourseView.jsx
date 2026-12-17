import React, { useState } from "react";
import { ArrowLeft, CircleCheckBig, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import TrainingStatusBadge from "@/components/training/TrainingStatusBadge";
import { courseStatus, formatDue, safeLink } from "@/lib/training";

// One course, read lesson by lesson. The course can only be marked complete from the
// last lesson, so every lesson has been opened first.
export default function TrainingCourseView({ course, onBack, onComplete }) {
  const lessons = course.lessons || [];
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lesson = lessons[index];
  const last = index >= lessons.length - 1;
  const link = safeLink(lesson?.link_url);

  // On success the list takes over, so there is nothing left to update here.
  const complete = async () => {
    setSaving(true); setError("");
    const message = await onComplete(course);
    if (message) { setError(message); setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All courses
      </button>
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-xl font-bold">{course.title}</h1>
          <TrainingStatusBadge status={courseStatus(course)} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Due {formatDue(course.due_date)}</p>
        {course.description && <p className="mt-3 text-sm">{course.description}</p>}
      </div>

      {lesson && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>Lesson {index + 1} of {lessons.length}</span>
            <Progress value={((index + 1) / lessons.length) * 100} className="h-1.5 w-32 bg-brand/20 [&>div]:bg-brand" />
          </div>
          <h2 className="mt-3 font-heading text-lg font-semibold">{lesson.title || `Lesson ${index + 1}`}</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{lesson.body}</p>
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
              <ExternalLink className="h-4 w-4" /> Open the lesson material
            </a>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</Button>
        {!last && <Button onClick={() => setIndex(index + 1)} className="bg-brand text-brand-foreground hover:bg-brand/90">Next lesson</Button>}
        {last && course.completed_at && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
            <CircleCheckBig className="h-4 w-4" /> Completed {formatDue(course.completed_at)}
          </p>
        )}
        {last && !course.completed_at && (
          <Button onClick={complete} disabled={saving} className="bg-success text-success-foreground hover:bg-success/90">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CircleCheckBig className="h-4 w-4" />}
            Mark course complete
          </Button>
        )}
      </div>
      {error && <p className="text-right text-sm font-medium text-critical">{error}</p>}
    </div>
  );
}