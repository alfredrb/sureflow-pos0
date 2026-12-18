import React, { useEffect, useState } from "react";
import moment from "moment";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LessonEditor from "@/components/training/admin/LessonEditor";
import AssigneePicker from "@/components/training/admin/AssigneePicker";
import CourseAISuggestions from "@/components/training/admin/CourseAISuggestions";
import { POS_ROLES, safeLink } from "@/lib/training";

const blank = () => ({
  title: "", description: "", due_date: moment().add(14, "days").format("YYYY-MM-DD"), status: "published",
  lessons: [{ title: "", body: "", link_url: "" }], assigned_roles: [], assigned_operator_ids: [],
});

const fromCourse = (c) => ({
  title: c.title || "", description: c.description || "", due_date: c.due_date || "", status: c.status || "draft",
  lessons: (c.lessons || []).map((l) => ({ title: l.title || "", body: l.body || "", link_url: l.link_url || "" })),
  assigned_roles: c.assigned_roles || [], assigned_operator_ids: c.assigned_operator_ids || [],
});

// Create or edit a course: its content, its due date and who it is assigned to.
export default function CourseFormDialog({ course, operators, onSave, onClose }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  // An AI draft fills the content only: the due date, status and assignments stay as set.
  const applyDraft = (d) => setForm((f) => ({
    ...f, title: d.title, description: d.description,
    lessons: d.lessons.map((l) => ({ title: l.title, body: l.body, link_url: "" })),
  }));

  useEffect(() => {
    if (!course) return;
    setError("");
    setForm(course.id ? fromCourse(course) : blank());
  }, [course]);

  const submit = async () => {
    const lessons = form.lessons
      .map((l) => ({ title: l.title.trim(), body: l.body.trim(), link_url: l.link_url.trim() }))
      .filter((l) => l.title || l.body || l.link_url);
    const publishing = form.status === "published";
    if (!form.title.trim()) return setError("Give the course a name.");
    if (!form.due_date) return setError("Choose a due date.");
    if (lessons.some((l) => l.link_url && !safeLink(l.link_url))) return setError("Lesson links must start with http:// or https://.");
    if (publishing && !lessons.length) return setError("Add at least one lesson before publishing.");
    if (publishing && !form.assigned_roles.length && !form.assigned_operator_ids.length) {
      return setError("Choose who the course is assigned to before publishing.");
    }
    setError(""); setSaving(true);
    try {
      await onSave({
        ...form, title: form.title.trim(), description: form.description.trim(), lessons,
        assigned_roles: POS_ROLES.filter((r) => form.assigned_roles.includes(r)),
        assigned_operator_ids: [...form.assigned_operator_ids].sort(),
      });
    } catch {
      setError("The course could not be saved. Try again.");
    }
    setSaving(false);
  };

  return (
    <Dialog open={!!course} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{course?.id ? "Edit course" : "New course"}</DialogTitle>
          <DialogDescription>Only a published course is assigned. Associates see it in the Training Center and at register sign-on.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <CourseAISuggestions courseName={form.title} roles={form.assigned_roles} onUse={applyDraft} />
          <div className="space-y-3">
            <div><Label>Course name</Label><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Anti-Fraud Compliance Training" /></div>
            <div><Label>Summary</Label><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="What the course covers" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Due date</Label><Input type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)} /></div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div>
            <h3 className="mb-2 font-heading text-sm font-semibold">Lessons</h3>
            <LessonEditor lessons={form.lessons} onChange={(v) => set("lessons", v)} />
          </div>
          <div>
            <h3 className="mb-2 font-heading text-sm font-semibold">Assign to</h3>
            <AssigneePicker roles={form.assigned_roles} operatorIds={form.assigned_operator_ids} operators={operators}
              onRolesChange={(v) => set("assigned_roles", v)} onOperatorsChange={(v) => set("assigned_operator_ids", v)} />
          </div>
          {error && <p className="text-sm font-medium text-critical">{error}</p>}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving} className="flex-1">Cancel</Button>
            <Button onClick={submit} disabled={saving} className="flex-1 bg-brand text-brand-foreground hover:bg-brand/90">
              {saving && <Loader2 className="animate-spin" />}
              {course?.id ? "Save changes" : "Create course"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}