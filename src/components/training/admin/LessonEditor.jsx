import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// The course content: lessons the associate reads in order.
export default function LessonEditor({ lessons, onChange }) {
  const update = (i, patch) => onChange(lessons.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-3">
      {lessons.map((l, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-border bg-muted p-3">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">Lesson {i + 1}</span>
            <Input value={l.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Lesson title" className="h-8 bg-background" />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove lesson ${i + 1}`}
              onClick={() => onChange(lessons.filter((_, idx) => idx !== i))}>
              <Trash2 />
            </Button>
          </div>
          <Textarea value={l.body} onChange={(e) => update(i, { body: e.target.value })} rows={4}
            placeholder="What the associate needs to read and know" className="bg-background" />
          <Input value={l.link_url} onChange={(e) => update(i, { link_url: e.target.value })}
            placeholder="Optional link to a video or document (https://...)" className="h-8 bg-background" />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...lessons, { title: "", body: "", link_url: "" }])}>
        <Plus /> Add lesson
      </Button>
    </div>
  );
}