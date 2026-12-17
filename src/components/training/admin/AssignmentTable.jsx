import React, { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import TrainingStatusBadge from "@/components/training/TrainingStatusBadge";
import { POS_ROLE_LABELS, byUrgency, formatDue, formatWhen, isLate } from "@/lib/training";

const MAX_ROWS = 200;

// Who has been assigned what, and where each of them stands. Opens the associate or
// the course record for follow-up.
export default function AssignmentTable({ rows, onOpenCourse, onOpenAssociate }) {
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const matches = rows.filter((r) => {
    if (status === "open" ? r.status === "completed" : status !== "all" && r.status !== status) return false;
    return !q || (r.operator.full_name || "").toLowerCase().includes(q)
      || String(r.operator.operator_id).toLowerCase().includes(q) || (r.course.title || "").toLowerCase().includes(q);
  }).sort(byUrgency);
  const shown = matches.slice(0, MAX_ROWS);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search associate or course" className="bg-card pl-9" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-card sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Not completed</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="due">Due</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Associate</TableHead><TableHead>Course</TableHead><TableHead>Due</TableHead>
              <TableHead>Status</TableHead><TableHead>Completed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((r) => (
              <TableRow key={`${r.course.id}|${r.operator.operator_id}`}>
                <TableCell>
                  <button onClick={() => onOpenAssociate(r.operator)} className="text-left font-medium text-brand hover:underline">{r.operator.full_name}</button>
                  <p className="font-mono text-xs text-muted-foreground">{r.operator.operator_id} · {POS_ROLE_LABELS[r.operator.role] || r.operator.role}</p>
                </TableCell>
                <TableCell><button onClick={() => onOpenCourse(r.course)} className="text-left hover:underline">{r.course.title}</button></TableCell>
                <TableCell className="whitespace-nowrap">{formatDue(r.course.due_date)}</TableCell>
                <TableCell><TrainingStatusBadge status={r.status} /></TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatWhen(r.completedAt)}{isLate(r) && <span className="ml-2 font-semibold text-warning">Late</span>}
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No assignments match.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {matches.length > MAX_ROWS && (
        <p className="text-xs text-muted-foreground">Showing the first {MAX_ROWS} of {matches.length}. Search or filter to narrow the list.</p>
      )}
    </div>
  );
}