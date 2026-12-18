import React from "react";
import { Button } from "@/components/ui/button";

// A suggested course, shown for review before it goes into the form.
export default function CourseSuggestionPreview({ draft, onUse, onDismiss }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-background p-3">
      <div>
        <p className="font-heading text-sm font-semibold">{draft.title}</p>
        {draft.description && <p className="mt-1 text-sm text-muted-foreground">{draft.description}</p>}
      </div>
      <ol className="space-y-2">
        {draft.lessons.map((l, i) => (
          <li key={i}>
            <p className="text-sm font-medium">{i + 1}. {l.title}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{l.body}</p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">
        Using it replaces the name, summary and lessons in this form. The due date, status and who it is assigned to stay as
        they are. Check it against store policy before publishing.
      </p>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={onUse} className="bg-brand text-brand-foreground hover:bg-brand/90">Use this draft</Button>
        <Button type="button" size="sm" variant="outline" onClick={onDismiss}>Dismiss</Button>
      </div>
    </div>
  );
}