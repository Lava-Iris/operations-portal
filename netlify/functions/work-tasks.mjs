import { requirePassword } from '../../lib/auth.mjs';
import { demoStatus } from '../../lib/demo.mjs';
import { json, methodNotAllowed, readJsonObject, serverError } from '../../lib/http.mjs';
import {
  validateEventId,
  validateWorkTaskCreate,
  validateWorkTaskId,
  validateWorkTaskUpdate,
} from '../../lib/validate.mjs';
import { createWorkTaskStore, StoreError } from '../../lib/workTasks.mjs';

const METHODS = ['GET', 'POST', 'PATCH', 'DELETE'];

const fail = (status, message) => json(status, { status: 'error', message });

export default async function handler(req) {
  if (!METHODS.includes(req.method)) return methodNotAllowed(METHODS.join(', '));

  const demo = demoStatus();
  if (demo.refusal) return demo.refusal;

  if (!demo.active) {
    const unauthorized = requirePassword(req);
    if (unauthorized) return unauthorized;
  }

  const store = createWorkTaskStore({ demo: demo.active });
  const url = new URL(req.url);

  try {
    if (req.method === 'GET') {
      const eventId = validateEventId(url.searchParams.get('eventId'));
      if (!eventId.ok) return fail(400, eventId.message);
      return json(200, { status: 'success', workTasks: await store.list(eventId.value) });
    }

    if (req.method === 'DELETE') {
      const id = validateWorkTaskId(url.searchParams.get('id'));
      if (!id.ok) return fail(400, id.message);
      if (!(await store.remove(id.value))) return fail(404, 'Work task not found.');
      return json(200, { status: 'success' });
    }

    const body = await readJsonObject(req);
    if (!body.ok) return fail(400, body.message);

    if (req.method === 'POST') {
      const input = validateWorkTaskCreate(body.value);
      if (!input.ok) return fail(400, input.message);
      if (!(await store.eventExists(input.value.eventId))) return fail(404, 'Event not found.');
      return json(201, { status: 'success', workTask: await store.create(input.value) });
    }

    const input = validateWorkTaskUpdate(body.value);
    if (!input.ok) return fail(400, input.message);
    const workTask = await store.update(input.value.id, input.value.changes);
    if (!workTask) return fail(404, 'Work task not found.');
    return json(200, { status: 'success', workTask });
  } catch (error) {
    if (error instanceof StoreError) return fail(error.status, error.message);
    return serverError('work-tasks', error);
  }
}
