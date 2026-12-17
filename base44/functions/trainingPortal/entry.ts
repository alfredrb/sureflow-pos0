import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { throttledPinCheck } from '../../shared/operatorPin.ts';
import { listAll } from '../../shared/listAll.ts';

// The associate-facing side of training. Courses and completion records are admin-only
// in the database, so an associate reaches them only through here: an Operator ID and
// PIN open a short session, and a completion is written by the server for the signed-in
// associate, never by the browser.
const SESSION_HOURS = 2;
const bad = (error, status = 400) => Response.json({ error }, { status });
const expired = () => Response.json({ ok: false, expired: true, error: 'Your training session has ended. Sign in again.' });

// A role assignment reaches the course's own store (every store when the course has
// none). A named associate is assigned wherever they work.
const isAssigned = (course, op) =>
  (course.assigned_operator_ids || []).includes(op.operator_id) ||
  ((course.assigned_roles || []).includes(op.role) && (!course.store_id || course.store_id === op.store_id));

async function trainingFor(svc, op) {
  const [courses, done] = await Promise.all([
    listAll(svc.TrainingCourse, { query: { status: 'published' } }),
    listAll(svc.TrainingCompletion, { query: { operator_id: op.operator_id } }),
  ]);
  const doneAt = new Map(done.map((c) => [c.course_id, c.completed_at]));
  return courses
    .filter((c) => isAssigned(c, op))
    .map((c) => ({
      id: c.id, title: c.title, description: c.description || '', due_date: c.due_date || '',
      lessons: c.lessons || [], completed_at: doneAt.get(c.id) || '',
    }))
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
}

const activeOperator = async (svc, operatorId) => {
  const id = String(operatorId || '').trim();
  if (!id) return null;
  return (await svc.Operator.filter({ operator_id: id })).find((o) => o.status === 'active') || null;
};

const publicOperator = (op) => ({ operator_id: op.operator_id, full_name: op.full_name, role: op.role });

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return bad('Unauthorized', 401);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const svc = base44.asServiceRole.entities;

    // Register sign-on: what is still waiting for this operator. Titles and due dates only.
    if (action === 'due') {
      const op = await activeOperator(svc, body.operator_id);
      if (!op) return Response.json({ courses: [] });
      const waiting = (await trainingFor(svc, op)).filter((c) => !c.completed_at);
      return Response.json({ courses: waiting.map((c) => ({ id: c.id, title: c.title, due_date: c.due_date })) });
    }

    if (action === 'sign_in') {
      // Same check and the same lockout as the register sign-on.
      const result = await throttledPinCheck(base44, user.id, {
        operator_id: body.operator_id, pin: body.pin, require_active: true,
      });
      if (!result.ok) {
        await new Promise((r) => setTimeout(r, 400)); // slows guessing
        return Response.json({ ok: false, error: result.error || 'Invalid Operator ID or PIN' });
      }
      const op = result.operator;
      const now = Date.now();
      // One session per associate, and expired ones are cleared as people sign in.
      await svc.TrainingSession.deleteMany({
        $or: [{ operator_id: op.operator_id }, { expires_at: { $lt: new Date(now).toISOString() } }],
      });
      const token = crypto.randomUUID() + crypto.randomUUID();
      await svc.TrainingSession.create({
        token, operator_id: op.operator_id, expires_at: new Date(now + SESSION_HOURS * 3600000).toISOString(),
      });
      return Response.json({ ok: true, token, operator: publicOperator(op), courses: await trainingFor(svc, op) });
    }

    // Everything below acts for the associate the session was opened by.
    const token = String(body.token || '').trim();
    if (!token) return expired();
    const session = (await svc.TrainingSession.filter({ token }))[0];
    if (!session || session.token !== token) return expired();

    if (action === 'sign_out') {
      await svc.TrainingSession.delete(session.id);
      return Response.json({ ok: true });
    }

    if (new Date(session.expires_at).getTime() < Date.now()) return expired();
    const op = await activeOperator(svc, session.operator_id);
    if (!op) return expired();

    if (action === 'my_training') {
      return Response.json({ ok: true, operator: publicOperator(op), courses: await trainingFor(svc, op) });
    }

    if (action === 'complete') {
      const courseId = String(body.course_id || '').trim();
      if (!courseId) return bad('course_id is required');
      const course = (await listAll(svc.TrainingCourse, { query: { status: 'published' } })).find((c) => c.id === courseId);
      if (!course || !isAssigned(course, op)) return bad('This course is not assigned to you', 404);
      const existing = (await svc.TrainingCompletion.filter({ course_id: course.id, operator_id: op.operator_id }))[0];
      if (existing) return Response.json({ ok: true, completed_at: existing.completed_at });
      const completed_at = new Date().toISOString();
      await svc.TrainingCompletion.create({
        course_id: course.id, course_title: course.title, operator_id: op.operator_id, operator_name: op.full_name,
        store_id: op.store_id || '', due_date: course.due_date || '', completed_at,
      });
      return Response.json({ ok: true, completed_at });
    }

    return bad('Unknown action');
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}