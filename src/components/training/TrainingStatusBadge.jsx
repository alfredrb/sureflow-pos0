import React from "react";
import { CircleCheck, Clock, TriangleAlert } from "lucide-react";

const STATUS = {
  overdue: { label: "Overdue", icon: TriangleAlert, cls: "bg-critical/10 text-critical" },
  due: { label: "Due", icon: Clock, cls: "bg-warning/10 text-warning" },
  completed: { label: "Completed", icon: CircleCheck, cls: "bg-success/10 text-success" },
};

export default function TrainingStatusBadge({ status }) {
  const meta = STATUS[status] || STATUS.due;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${meta.cls}`}>
      <Icon className="h-3 w-3" />{meta.label}
    </span>
  );
}