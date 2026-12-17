import React, { useEffect, useState } from "react";
import { GraduationCap, Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import TrainingSignIn from "@/components/training/portal/TrainingSignIn";
import TrainingCourseList from "@/components/training/portal/TrainingCourseList";
import TrainingCourseView from "@/components/training/portal/TrainingCourseView";
import { POS_ROLE_LABELS, clearTrainingSession, loadTrainingSession, trainingApi } from "@/lib/training";

// The associate training area. It has its own sign-in and is separate from the
// register: nothing here opens a sale or reads register data.
export default function TrainingPortal() {
  const [session, setSession] = useState(loadTrainingSession);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(!!session);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openId, setOpenId] = useState(null);

  const endSession = () => { clearTrainingSession(); setSession(null); setCourses([]); setOpenId(null); };

  // Picks up a session kept from earlier in this browser tab.
  const loadCourses = async () => {
    setLoading(true); setLoadFailed(false);
    try {
      const data = await trainingApi("my_training", { token: session.token });
      if (data.ok) setCourses(data.courses || []);
      else endSession();
    } catch {
      setLoadFailed(true);
    }
    setLoading(false);
  };

  useEffect(() => { if (session?.token) loadCourses(); }, []);

  const signedIn = (data) => {
    setSession({ token: data.token, operator: data.operator });
    setCourses(data.courses || []);
  };

  const signOut = async () => {
    const token = session.token;
    endSession();
    await trainingApi("sign_out", { token });
  };

  // Returns a message when the completion could not be recorded.
  const complete = async (course) => {
    let data;
    try {
      data = await trainingApi("complete", { token: session.token, course_id: course.id });
    } catch (e) {
      return e.response?.data?.error || "The completion was not recorded. Try again.";
    }
    if (!data.ok) { endSession(); return ""; }
    setCourses((list) => list.map((c) => (c.id === course.id ? { ...c, completed_at: data.completed_at } : c)));
    setOpenId(null);
    return "";
  };

  if (!session) return <TrainingSignIn onSignedIn={signedIn} />;

  const open = courses.find((c) => c.id === openId);
  return (
    <div className="min-h-screen bg-muted font-body text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="font-heading font-bold leading-tight">Training Center</p>
              <p className="text-xs text-muted-foreground">
                {session.operator.full_name} · {POS_ROLE_LABELS[session.operator.role] || session.operator.role}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut}><LogOut /> Sign out</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>
        ) : loadFailed ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="font-heading font-semibold">Your training could not be loaded</p>
            <p className="mt-1 text-sm text-muted-foreground">Check the connection and try again.</p>
            <Button onClick={loadCourses} className="mt-4 bg-brand text-brand-foreground hover:bg-brand/90">Try again</Button>
          </div>
        ) : open ? (
          <TrainingCourseView key={open.id} course={open} onBack={() => setOpenId(null)} onComplete={complete} />
        ) : (
          <TrainingCourseList courses={courses} onOpen={setOpenId} />
        )}
      </main>
    </div>
  );
}