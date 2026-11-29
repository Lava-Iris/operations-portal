// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const scratch = mkdtempSync(join(tmpdir(), 'wds-work-tasks-test-'));
process.env.TMPDIR = scratch;

const sheets = { spreadsheets: { values: { get: vi.fn(), append: vi.fn(), update: vi.fn(), clear: vi.fn() } } };
vi.mock('../../lib/google.mjs', () => ({ getGoogleClients: () => ({ sheets }) }));

const { default: handler } = await import('./work-tasks.mjs');
const { demoScratchPath } = await import('../../lib/demo.mjs');

const PASSWORD = 'a-long-test-password';
const EVENT = 'TASK-1750000000000';
const OTHER_EVENT = 'TASK-1750100000000';

function call(method, { query = '', body, password } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (password) headers['X-Portal-Password'] = password;
  return handler(new Request(`http://localhost/api/work-tasks${query}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe('work-tasks API in demo mode', () => {
  beforeAll(() => {
    process.env.DEMO_MODE = '1';
    process.env.NETLIFY_DEV = 'true';
    delete process.env.CONTEXT;
  });

  beforeEach(() => rmSync(demoScratchPath('wds-portal-demo-work-tasks.json'), { force: true }));

  afterEach(() => vi.clearAllMocks());

  const create = (overrides = {}) =>
    call('POST', { body: { eventId: EVENT, title: 'Book the venue', ...overrides } });

  it('creates a task tied to the event id without calling Google', async () => {
    const response = await create({ description: 'Hall B', assignee: 'Aisha', dueDate: '2026-05-01' });
    expect(response.status).toBe(201);
    const { workTask } = await response.json();
    expect(workTask).toMatchObject({ eventId: EVENT, title: 'Book the venue', status: 'To do', assignee: 'Aisha', dueDate: '2026-05-01' });
    expect(sheets.spreadsheets.values.get).not.toHaveBeenCalled();
    expect(sheets.spreadsheets.values.append).not.toHaveBeenCalled();
  });

  it('lists only the requested event\'s tasks', async () => {
    await create({ title: 'Mine' });
    await call('POST', { body: { eventId: OTHER_EVENT, title: 'Theirs' } });
    const { workTasks } = await (await call('GET', { query: `?eventId=${EVENT}` })).json();
    expect(workTasks.map((task) => task.title)).toEqual(['Mine']);
  });

  it('validates required fields, dates, lengths and statuses', async () => {
    expect((await create({ title: '   ' })).status).toBe(400);
    expect((await create({ dueDate: '2026-02-31' })).status).toBe(400);
    expect((await create({ title: 'x'.repeat(121) })).status).toBe(400);
    expect((await create({ status: 'Blocked' })).status).toBe(400);
    expect((await create({ assignee: { name: 'x' } })).status).toBe(400);
    expect((await call('POST', { body: { title: 'No event' } })).status).toBe(400);
    expect((await call('GET')).status).toBe(400);
  });

  it('rejects an unknown event', async () => {
    const response = await call('POST', { body: { eventId: 'TASK-missing', title: 'Orphan' } });
    expect(response.status).toBe(404);
  });

  it('updates details, assignee and status, and rejects unsupported statuses', async () => {
    const { workTask } = await (await create()).json();
    const response = await call('PATCH', { body: { workTaskId: workTask.workTaskId, title: 'Confirm venue', assignee: '', status: 'In progress' } });
    expect(response.status).toBe(200);
    expect((await response.json()).workTask).toMatchObject({ title: 'Confirm venue', assignee: '', status: 'In progress', eventId: EVENT });

    expect((await call('PATCH', { body: { workTaskId: workTask.workTaskId, status: 'Blocked' } })).status).toBe(400);
    expect((await call('PATCH', { body: { workTaskId: workTask.workTaskId, title: '' } })).status).toBe(400);
    expect((await call('PATCH', { body: { workTaskId: workTask.workTaskId } })).status).toBe(400);
    expect((await call('PATCH', { body: { workTaskId: 'WT-missing', title: 'x' } })).status).toBe(404);

    const { workTasks } = await (await call('GET', { query: `?eventId=${EVENT}` })).json();
    expect(workTasks[0]).toMatchObject({ title: 'Confirm venue', status: 'In progress' });
  });

  it('deletes a task and reports 404 afterwards', async () => {
    const { workTask } = await (await create()).json();
    expect((await call('DELETE', { query: `?id=${workTask.workTaskId}` })).status).toBe(200);
    const { workTasks } = await (await call('GET', { query: `?eventId=${EVENT}` })).json();
    expect(workTasks).toEqual([]);
    expect((await call('DELETE', { query: `?id=${workTask.workTaskId}` })).status).toBe(404);
    expect((await call('DELETE')).status).toBe(400);
  });

  it('refuses writes where the demo store is not shared', async () => {
    process.env.NETLIFY_DEV = 'false';
    try {
      const response = await create();
      expect(response.status).toBe(403);
      expect((await response.json()).message).toMatch(/read-only/);
    } finally {
      process.env.NETLIFY_DEV = 'true';
    }
  });

  it('refuses demo mode in production', async () => {
    process.env.CONTEXT = 'production';
    try {
      expect((await call('GET', { query: `?eventId=${EVENT}` })).status).toBe(503);
    } finally {
      delete process.env.CONTEXT;
    }
  });
});

describe('work-tasks API with Google Sheets', () => {
  beforeAll(() => {
    process.env.DEMO_MODE = '0';
    process.env.PORTAL_PASSWORD = PASSWORD;
    process.env.GOOGLE_SHEET_ID = 'sheet';
  });

  afterEach(() => vi.resetAllMocks());

  const sheetRow = (id, eventId, title = 'Task') => [id, eventId, title, '', '', '', 'To do', 'c', 'u'];
  const mockGet = (byRange) =>
    sheets.spreadsheets.values.get.mockImplementation(async ({ range }) => ({ data: { values: byRange[range] ?? [] } }));

  it('returns 401 without the password', async () => {
    expect((await call('GET', { query: `?eventId=${EVENT}` })).status).toBe(401);
    expect((await call('POST', { body: { eventId: EVENT, title: 'x' }, password: 'wrong-password-123' })).status).toBe(401);
    expect(sheets.spreadsheets.values.get).not.toHaveBeenCalled();
  });

  it('lists only rows whose event id matches exactly, ignoring blank rows', async () => {
    mockGet({ 'WorkTasks!A2:I': [sheetRow('WT-1', EVENT, 'A'), [], sheetRow('WT-2', OTHER_EVENT, 'B'), sheetRow('WT-3', `${EVENT}0`, 'C')] });
    const { workTasks } = await (await call('GET', { query: `?eventId=${EVENT}`, password: PASSWORD })).json();
    expect(workTasks.map((task) => task.workTaskId)).toEqual(['WT-1']);
  });

  it('creates a row with RAW input keyed by the event id', async () => {
    mockGet({ 'Tasks!A2:A': [[EVENT]] });
    sheets.spreadsheets.values.append.mockResolvedValue({});
    const response = await call('POST', { body: { eventId: EVENT, title: '=IMPORTDATA("x")' }, password: PASSWORD });
    expect(response.status).toBe(201);
    const request = sheets.spreadsheets.values.append.mock.calls[0][0];
    expect(request).toMatchObject({ range: 'WorkTasks!A:I', valueInputOption: 'RAW' });
    expect(request.requestBody.values[0].slice(1, 3)).toEqual([EVENT, '=IMPORTDATA("x")']);
  });

  it('rejects creation for an event that is not in the Tasks sheet', async () => {
    mockGet({ 'Tasks!A2:A': [[OTHER_EVENT]] });
    const response = await call('POST', { body: { eventId: EVENT, title: 'x' }, password: PASSWORD });
    expect(response.status).toBe(404);
    expect(sheets.spreadsheets.values.append).not.toHaveBeenCalled();
  });

  it('updates and clears the matching row only', async () => {
    mockGet({ 'WorkTasks!A2:I': [sheetRow('WT-1', EVENT), sheetRow('WT-2', EVENT, 'Second')] });
    sheets.spreadsheets.values.update.mockResolvedValue({});
    sheets.spreadsheets.values.clear.mockResolvedValue({});

    const updated = await call('PATCH', { body: { workTaskId: 'WT-2', status: 'Done' }, password: PASSWORD });
    expect(updated.status).toBe(200);
    expect(sheets.spreadsheets.values.update.mock.calls[0][0]).toMatchObject({ range: 'WorkTasks!A3:I3', valueInputOption: 'RAW' });

    const removed = await call('DELETE', { query: '?id=WT-1', password: PASSWORD });
    expect(removed.status).toBe(200);
    expect(sheets.spreadsheets.values.clear.mock.calls[0][0]).toMatchObject({ range: 'WorkTasks!A2:I2' });

    expect((await call('DELETE', { query: '?id=WT-9', password: PASSWORD })).status).toBe(404);
  });

  it('reports Sheets failures as errors, never as an empty list', async () => {
    sheets.spreadsheets.values.get.mockRejectedValue(new Error('quota'));
    const response = await call('GET', { query: `?eventId=${EVENT}`, password: PASSWORD });
    expect(response.status).toBe(502);
    expect((await response.json()).status).toBe('error');
  });
});
