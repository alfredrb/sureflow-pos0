import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/authz.ts';

// Drafts a training course (name, summary, lessons) for the admin course form.
// Admin only. The draft goes back to the form to be reviewed and edited: nothing is
// saved here, and who a course is assigned to is never part of a suggestion.

const AUDIENCE = {
  cashier: 'cashiers',
  csm: 'customer service managers (CSMs)',
  manager: 'store managers',
  technician: 'register technicians',
  loss_prevention: 'loss prevention staff',
  vendor: 'vendor representatives',
};
const clip = (value, max) => String(value || '').trim().slice(0, max);

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { error } = await requireAdmin(base44);
    if (error) return error;

    const input = await req.json().catch(() => ({}));
    const topic = clip(input.topic, 300);
    if (topic.length < 3) return Response.json({ error: 'Say what the course should cover.' }, { status: 400 });
    const roles = [...new Set(Array.isArray(input.roles) ? input.roles : [])]
      .filter((r) => typeof r === 'string' && Object.hasOwn(AUDIENCE, r));
    const audience = roles.length ? roles.map((r) => AUDIENCE[r]).join(', ') : 'store associates';

    const draft = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: [
        'You write staff training for a retail store that runs the SureFlow POS register system.',
        `Draft one short training course for: ${audience}.`,
        `The course should cover: """${topic}"""`,
        '',
        'Rules:',
        '- 3 to 5 lessons, read in order on a screen. Each lesson has a short title and a body of 80 to 160 words.',
        '- Plain text only: no markdown, no headings, no asterisks. Use short paragraphs separated by a blank line, and lines starting with "- " for steps or lists.',
        '- Practical and specific to working in a store: what to do, what to say, and when to call a CSM or Manager.',
        '- Do not invent store-specific facts such as dollar limits, phone numbers, names, laws or policy numbers. Where a rule varies by store, tell the reader to follow store policy or ask a CSM or Manager.',
        '- No links, and no placeholders such as [store name].',
        '- title: at most 60 characters. description: one or two sentences saying what the course covers.',
      ].join('\n'),
      response_json_schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          lessons: {
            type: 'array',
            items: {
              type: 'object',
              properties: { title: { type: 'string' }, body: { type: 'string' } },
              required: ['title', 'body'],
            },
          },
        },
        required: ['title', 'description', 'lessons'],
      },
    });

    const lessons = (Array.isArray(draft?.lessons) ? draft.lessons : [])
      .map((l) => ({ title: clip(l?.title, 120), body: clip(l?.body, 2500) }))
      .filter((l) => l.title && l.body)
      .slice(0, 6);
    const title = clip(draft?.title, 120);
    if (!title || !lessons.length) return Response.json({ error: 'No suggestion came back. Try again.' }, { status: 502 });
    return Response.json({ suggestion: { title, description: clip(draft?.description, 400), lessons } });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}