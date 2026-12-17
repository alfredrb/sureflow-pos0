import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatWhen } from "@/lib/training";

const DECISION = {
  allowed: { label: "Allowed to continue", cls: "bg-warning/10 text-warning" },
  required: { label: "Training required first", cls: "bg-brand/10 text-brand" },
};

// What supervisors decided when an associate signed on at a register with overdue
// training, newest first.
export default function DecisionLog({ access }) {
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPage = async (cursor) => {
    setLoading(true);
    const options = { sort: "-created_date", limit: 50, ...(cursor ? { cursor } : {}) };
    // A store sees its own decisions, plus any that carry no store at all.
    const page = access.storeScope === "all"
      ? await base44.entities.TrainingDecision.list(options)
      : await base44.entities.TrainingDecision.filter({ store_id: { $in: [...access.storeScope, ""] } }, options);
    setItems((prev) => (cursor ? [...prev, ...page.items] : page.items));
    setNext(page.has_more ? page.next_cursor : null);
    setLoading(false);
  };

  useEffect(() => { loadPage(null); }, [access]);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead><TableHead>Associate</TableHead><TableHead>Decision</TableHead>
              <TableHead>Supervisor</TableHead><TableHead>Register</TableHead><TableHead>Courses waiting</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((d) => {
              const meta = DECISION[d.decision] || DECISION.allowed;
              return (
                <TableRow key={d.id}>
                  <TableCell className="whitespace-nowrap">{formatWhen(d.decided_at)}</TableCell>
                  <TableCell>
                    <p className="font-medium">{d.operator_name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{d.operator_id}</p>
                  </TableCell>
                  <TableCell><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${meta.cls}`}>{meta.label}</span></TableCell>
                  <TableCell>{d.supervisor_name}</TableCell>
                  <TableCell className="font-mono">{d.register_id || "Unknown"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {(d.courses || []).map((c) => `${c.title} (due ${c.due_date || "no date"})`).join(", ")}
                  </TableCell>
                </TableRow>
              );
            })}
            {!loading && items.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No supervisor decisions yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {loading && <div className="flex justify-center p-4"><Loader2 className="h-5 w-5 animate-spin text-brand" /></div>}
      {!loading && next && <Button variant="outline" onClick={() => loadPage(next)}>Load more</Button>}
    </div>
  );
}