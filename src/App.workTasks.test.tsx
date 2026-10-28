import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import type { WorkTask } from './types';

const events = [
  { taskId: 'T-1', taskName: 'Intro Workshop', status: 'Pending', driveUrl: '', qrUrl: '', createdAt: '', eventDate: '2026-05-14', eventLocation: 'Hall B', eventOneLiner: '' },
  { taskId: 'T-2', taskName: 'Intro Workshop', status: 'Pending', driveUrl: '', qrUrl: '', createdAt: '', eventDate: '', eventLocation: '', eventOneLiner: '' },
];

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function stored(overrides: Partial<WorkTask>): WorkTask {
  return { workTaskId: 'WT-0', eventId: 'T-1', title: '', description: '', assignee: '', dueDate: '', status: 'To do', createdAt: '', updatedAt: '', ...overrides };
}

function mockApi(initial: WorkTask[] = []) {
  const db = [...initial];
  let counter = 0;
  const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
  const fail: { next?: () => Response } = {};

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    calls.push({ method, url, body });

    if (url.startsWith('/api/tasks')) return reply(200, { status: 'success', tasks: events });
    if (fail.next && url.startsWith('/api/work-tasks')) {
      const next = fail.next;
      fail.next = undefined;
      return next();
    }
    const params = new URL(url, 'http://x').searchParams;
    if (method === 'GET') return reply(200, { status: 'success', workTasks: db.filter((t) => t.eventId === params.get('eventId')) });
    if (method === 'POST') {
      const task = stored({ ...(body as Partial<WorkTask>), workTaskId: `WT-${++counter}` });
      db.push(task);
      return reply(201, { status: 'success', workTask: task });
    }
    if (method === 'PATCH') {
      const task = db.find((t) => t.workTaskId === body?.workTaskId)!;
      Object.assign(task, body);
      return reply(200, { status: 'success', workTask: task });
    }
    db.splice(db.findIndex((t) => t.workTaskId === params.get('id')), 1);
    return reply(200, { status: 'success' });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { db, calls, fail };
}

function openEvent(id: string) {
  sessionStorage.setItem('wds-portal-password', 'pw');
  window.history.pushState({}, '', `/events/${id}`);
  render(<App />);
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('work tasks in the event view', () => {
  it('lists only the tasks of the event in the URL, even when event names collide', async () => {
    mockApi([stored({ workTaskId: 'a', eventId: 'T-1', title: 'First event task' }), stored({ workTaskId: 'b', eventId: 'T-2', title: 'Second event task' })]);
    openEvent('T-2');
    expect(await screen.findByText('Second event task')).toBeInTheDocument();
    expect(screen.queryByText('First event task')).not.toBeInTheDocument();
  });

  it('creates a task for the event and shows it after the list is reloaded', async () => {
    const { calls } = mockApi();
    openEvent('T-1');
    await userEvent.click(await screen.findByRole('button', { name: 'Create the first task' }));
    await userEvent.type(screen.getByLabelText(/Title/), 'Book venue');
    await userEvent.type(screen.getByLabelText('Description'), 'Hall B');
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(await screen.findByText('Book venue')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Title/)).not.toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ eventId: 'T-1', title: 'Book venue', description: 'Hall B' });
    expect(calls.filter((c) => c.method === 'GET' && c.url.startsWith('/api/work-tasks'))).toHaveLength(2);
  });

  it('shows the API validation message and keeps the form open', async () => {
    const { fail } = mockApi();
    openEvent('T-1');
    await userEvent.click(await screen.findByRole('button', { name: 'Create the first task' }));
    await userEvent.type(screen.getByLabelText(/Title/), 'x');
    fail.next = () => reply(400, { status: 'error', message: 'dueDate must be in YYYY-MM-DD format.' });
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('dueDate must be in YYYY-MM-DD format.');
    expect(screen.getByLabelText(/Title/)).toHaveValue('x');
  });

  it('moves a task to a new status group and persists it', async () => {
    const { db, calls } = mockApi([stored({ workTaskId: 'a', title: 'Book venue' })]);
    openEvent('T-1');
    await userEvent.selectOptions(await screen.findByLabelText('Status for Book venue'), 'Done');
    expect(await screen.findByRole('heading', { level: 3, name: /Done/ })).toBeInTheDocument();
    expect(db[0].status).toBe('Done');
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ status: 'Done', workTaskId: 'a' });
  });

  it('deletes after confirmation and returns to the empty state', async () => {
    const { db } = mockApi([stored({ workTaskId: 'a', title: 'Book venue' })]);
    openEvent('T-1');
    await userEvent.click(await screen.findByRole('button', { name: /Delete/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(await screen.findByText(/No tasks have been created/)).toBeInTheDocument();
    expect(db).toHaveLength(0);
  });

  it('shows a load failure instead of an empty list and keeps the session', async () => {
    const { fail } = mockApi();
    fail.next = () => reply(502, { status: 'error', message: 'Could not load work tasks in the sheet database.' });
    openEvent('T-1');
    expect(await screen.findByText('Could not load work tasks in the sheet database.')).toBeInTheDocument();
    expect(screen.queryByText(/No tasks have been created/)).not.toBeInTheDocument();
    expect(sessionStorage.getItem('wds-portal-password')).toBe('pw');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/No tasks have been created/)).toBeInTheDocument();
  });

  it('treats a network failure on save as an error and keeps the session', async () => {
    const { fail } = mockApi([stored({ workTaskId: 'a', title: 'Book venue' })]);
    openEvent('T-1');
    await userEvent.click(await screen.findByRole('button', { name: /Delete/ }));
    fail.next = () => { throw new TypeError('offline'); };
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(await screen.findByText(/Could not reach the portal/)).toBeInTheDocument();
    expect(sessionStorage.getItem('wds-portal-password')).toBe('pw');
  });

  it('returns to the password gate on 401', async () => {
    const { fail } = mockApi([stored({ workTaskId: 'a', title: 'Book venue' })]);
    openEvent('T-1');
    const card = (await screen.findByText('Book venue')).closest('li')!;
    fail.next = () => reply(401, { status: 'error', message: 'Incorrect password.' });
    await userEvent.selectOptions(within(card).getByLabelText('Status for Book venue'), 'Done');
    expect(await screen.findByLabelText('Portal Password')).toBeInTheDocument();
    expect(sessionStorage.getItem('wds-portal-password')).toBeNull();
  });
});
