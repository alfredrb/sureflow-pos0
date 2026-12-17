import React from "react";
import { isOverdue } from "@/lib/training";

// The Course / Due table on the register's Training Due notice.
export default function TrainingDueTable({ courses }) {
  return (
    <div className="mt-3 max-h-56 overflow-y-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-muted">
            <th className="border border-border px-3 py-1.5 text-center font-semibold">Course</th>
            <th className="w-36 border border-border px-3 py-1.5 text-center font-semibold">Due</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((c) => {
            const overdue = isOverdue(c.due_date);
            return (
              <tr key={c.id}>
                <td className="border border-border px-3 py-1.5">{c.title}</td>
                <td className={`border border-border px-3 py-1.5 text-center font-mono ${overdue ? "font-semibold text-critical" : ""}`}>
                  {c.due_date || "No date"}
                  {overdue && <span className="block font-body text-[10px] uppercase tracking-wide">Overdue</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}