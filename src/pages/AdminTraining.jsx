import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Plus } from "lucide-react";
import { base44 } from "@/api/data";
import { listAll } from "@/lib/listAll";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { isStoreInScope } from "@/lib/adminAccess";
import { scopeOperatorList } from "@/lib/peopleScope";
import { lpStoreId } from "@/lib/lpScope";
import { logAuditEvent } from "@/lib/auditLogger";
import { courseChanges } from "@/lib/trainingAudit";
import { assignmentSummary, buildAssignments, countByStatus } from "@/lib/training";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import TrainingStatTiles from "@/components/training/admin/TrainingStatTiles";
import CourseTable from "@/components/training/admin/CourseTable";
import CourseFormDialog from "@/components/training/admin/CourseFormDialog";
import AssignmentTable from "@/components/training/admin/AssignmentTable";
import TrainingRecordDialog from "@/components/training/admin/TrainingRecordDialog";
import DecisionLog from "@/components/training/admin/DecisionLog";

const PAGE = "/admin/training";

// Where supervisors build courses, assign them and follow completion.
export default function AdminTraining() {
  const { access, adminOperator } = useStoreScope();
  const [data, setData] = useState({ courses: [], operators: [], completions: [] });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // a course, or {} for a new one
  const [record, setRecord] = useState(null); // { kind: "course" | "associate", id }
  const [showArchived, setShowArchived] = useState(false);
  const { toast } = useToast();
  const actorName = adminOperator?.full_name || "";
  // A new course is filed under the store this admin works in; blank = every store.
  const ownStore = lpStoreId(access);
  // A store edits its own courses. A course for every store is HQ's to change.
  const canEdit = (course) => access.role === "hq_admin" || (course.store_id || "") === ownStore;

  const load = async () => {
    const [courses, operators, completions] = await Promise.all([
      listAll(base44.entities.TrainingCourse, { sort: "due_date" }),
      listAll(base44.entities.Operator),
      listAll(base44.entities.TrainingCompletion),
    ]);
    setData({ courses, operators, completions });
  };
  useEffect(() => { load().finally(() => setLoading(false)); }, []);
  useRealtimeSync(["TrainingCourse", "TrainingCompletion", "Operator"], load);

  // Everything on the page follows the store selected in the header.
  const courses = useMemo(() => data.courses.filter((c) => isStoreInScope(access, c.store_id)), [data.courses, access]);
  const operators = useMemo(() => scopeOperatorList(access, data.operators), [data.operators, access]);
  const rows = useMemo(() => buildAssignments(courses, operators, data.completions), [courses, operators, data.completions]);
  const stats = useMemo(() => {
    const map = {};
    rows.forEach((r) => {
      const s = map[r.course.id] || (map[r.course.id] = { total: 0, completed: 0, overdue: 0 });
      s.total += 1;
      if (r.status === "completed") s.completed += 1;
      if (r.status === "overdue") s.overdue += 1;
    });
    return map;
  }, [rows]);
  const pickable = useMemo(
    () => operators.filter((o) => o.status === "active").sort((a, b) => (a.full_name || "").localeCompare(b.full_name || "")),
    [operators]
  );

  const save = async (form) => {
    const who = assignmentSummary(form);
    if (editing.id) {
      await base44.entities.TrainingCourse.update(editing.id, { ...form, updated_by_name: actorName });
      await logAuditEvent({
        action: "Updated Training Course", category: "configuration", page: PAGE, store_id: editing.store_id || "",
        description: `Course "${form.title}" updated: due ${form.due_date}, ${form.status}, assigned to ${who}.`,
        changes: courseChanges(editing, form),
      });
    } else {
      await base44.entities.TrainingCourse.create({ ...form, store_id: ownStore, created_by_name: actorName, updated_by_name: actorName });
      await logAuditEvent({
        action: "Created Training Course", category: "configuration", page: PAGE, store_id: ownStore,
        description: `Course "${form.title}" created as ${form.status}: due ${form.due_date}, ${form.lessons.length} lesson(s), assigned to ${who}.`,
      });
    }
    toast({ title: editing.id ? "Course saved" : "Course created" });
    setEditing(null);
    await load();
  };

  const setStatus = async (course, status) => {
    const archived = status === "archived";
    await base44.entities.TrainingCourse.update(course.id, { status, updated_by_name: actorName });
    await logAuditEvent({
      action: archived ? "Archived Training Course" : "Restored Training Course", category: "configuration", page: PAGE,
      store_id: course.store_id || "",
      description: archived
        ? `Course "${course.title}" archived. It is no longer assigned to anyone; completion history is kept.`
        : `Course "${course.title}" restored as a draft.`,
      changes: [{ field: "status", from: course.status, to: status }],
    });
    toast({ title: archived ? "Course archived" : "Course restored as a draft" });
    await load();
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-10">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
      </div>
    );
  }

  const openRecord = record && (record.kind === "course"
    ? { kind: "course", course: courses.find((c) => c.id === record.id) }
    : { kind: "associate", operator: operators.find((o) => o.operator_id === record.id) });
  const openCourse = (c) => setRecord({ kind: "course", id: c.id });

  return (
    <div className="w-full space-y-6 p-4 font-body text-foreground sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-bold sm:text-3xl">
            <GraduationCap className="h-7 w-7 text-brand" /> Training Courses
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create courses, assign them by POS role or to selected associates, and follow completion. Associates sign in at
            the <Link to="/training" className="font-medium text-brand hover:underline">Training Center</Link> with their Operator ID and PIN.
          </p>
        </div>
        <Button onClick={() => setEditing({})} className="bg-brand text-brand-foreground hover:bg-brand/90"><Plus /> New course</Button>
      </div>

      <TrainingStatTiles counts={countByStatus(rows)} />

      <Tabs defaultValue="courses">
        <TabsList>
          <TabsTrigger value="courses">Courses</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="decisions">Supervisor decisions</TabsTrigger>
        </TabsList>
        <TabsContent value="courses" className="space-y-3">
          <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
            <Switch checked={showArchived} onCheckedChange={setShowArchived} /> Show archived courses
          </label>
          <CourseTable courses={courses.filter((c) => showArchived || c.status !== "archived")} stats={stats}
            canEdit={canEdit} onOpen={openCourse} onEdit={setEditing} onSetStatus={setStatus} />
        </TabsContent>
        <TabsContent value="assignments">
          <AssignmentTable rows={rows} onOpenCourse={openCourse}
            onOpenAssociate={(o) => setRecord({ kind: "associate", id: o.operator_id })} />
        </TabsContent>
        <TabsContent value="decisions"><DecisionLog access={access} /></TabsContent>
      </Tabs>

      <CourseFormDialog course={editing} operators={pickable} onSave={save} onClose={() => setEditing(null)} />
      <TrainingRecordDialog record={openRecord} rows={rows} onClose={() => setRecord(null)} />
    </div>
  );
}