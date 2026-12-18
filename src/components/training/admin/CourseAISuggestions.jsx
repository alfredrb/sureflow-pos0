import React, { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CourseSuggestionPreview from "@/components/training/admin/CourseSuggestionPreview";

// Drafts a course name, summary and lessons from a short description. Nothing reaches
// the form until the admin chooses to use the draft.
export default function CourseAISuggestions({ courseName, roles, onUse }) {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  // With nothing typed here, the course name already in the form is the subject.
  const subject = topic.trim() || courseName.trim();
  const ready = subject.length >= 3 && !loading;

  const suggest = async () => {
    setLoading(true); setError("");
    try {
      const res = await base44.functions.invoke("suggestTrainingCourse", { topic: subject, roles });
      setDraft(res.data.suggestion);
    } catch {
      setError("A suggestion could not be made. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-3 rounded-lg border border-brand/30 bg-brand/5 p-3">
      <div>
        <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold"><Sparkles className="h-4 w-4 text-brand" /> AI suggestions</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Say what the course should cover, or leave this blank to use the course name, and get a name, summary and lessons to edit.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={300} className="bg-background"
          placeholder="e.g. Spotting counterfeit bills at the register"
          onKeyDown={(e) => { if (e.key === "Enter" && ready) suggest(); }} />
        <Button type="button" variant="outline" onClick={suggest} disabled={!ready} className="bg-background">
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {loading ? "Writing" : draft ? "Suggest again" : "Suggest"}
        </Button>
      </div>
      {error && <p className="text-sm font-medium text-critical">{error}</p>}
      {draft && !loading && (
        <CourseSuggestionPreview draft={draft} onUse={() => { onUse(draft); setDraft(null); }} onDismiss={() => setDraft(null)} />
      )}
    </div>
  );
}