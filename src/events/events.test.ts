import { describe, expect, it } from 'vitest';
import { findEvent } from './eventSource';
import { groupTasksByStatus, UNKNOWN_STATUS } from './groupTasks';
import { formatEventDate } from '../lib/formatDate';
import { safeHttpsUrl } from '../lib/safeUrl';
import { workTasksForEvent } from './workTasks';
import type { Task, WorkTask } from '../types';

const task = (overrides: Partial<Task> = {}): Task => ({
  taskId: 'TASK-1',
  taskName: 'Workshop',
  status: 'Pending',
  driveUrl: '',
  qrUrl: '',
  createdAt: '',
  eventDate: '',
  eventLocation: '',
  eventOneLiner: '',
  ...overrides,
});

const workTask = (overrides: Partial<WorkTask> = {}): WorkTask => ({
  workTaskId: 'WT-1',
  eventId: 'A',
  title: 'Book venue',
  description: '',
  assignee: '',
  dueDate: '',
  status: 'To do',
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

describe('event selection', () => {
  const tasks = [task({ taskId: 'A', taskName: 'Same name' }), task({ taskId: 'B', taskName: 'Same name' })];

  it('selects by id even when display values collide', () => {
    expect(findEvent(tasks, 'B')?.id).toBe('B');
  });

  it('returns null for an unknown event', () => {
    expect(findEvent(tasks, 'missing')).toBeNull();
  });

  it('cannot select a task without an id', () => {
    expect(findEvent([task({ taskId: '' })], '')).toBeNull();
  });
});

describe('work task association', () => {
  const tasks = [
    workTask({ workTaskId: '1', eventId: 'A', title: 'Same title' }),
    workTask({ workTaskId: '2', eventId: 'B', title: 'Same title' }),
  ];

  it('returns only tasks whose event id matches exactly', () => {
    expect(workTasksForEvent(tasks, 'B').map((t) => t.workTaskId)).toEqual(['2']);
    expect(workTasksForEvent(tasks, 'missing')).toEqual([]);
  });

  it('does not match by event name, title or prefix', () => {
    expect(workTasksForEvent(tasks, 'Workshop')).toEqual([]);
    expect(workTasksForEvent(tasks, '')).toEqual([]);
  });

  it('keeps tasks with the event when its display name changes', () => {
    const before = findEvent([task({ taskId: 'A', taskName: 'Old name' })], 'A');
    const after = findEvent([task({ taskId: 'A', taskName: 'New name' })], 'A');
    expect(before?.id).toBe(after?.id);
    expect(workTasksForEvent(tasks, after!.id).map((t) => t.workTaskId)).toEqual(['1']);
  });
});

describe('task grouping', () => {
  it('orders supported statuses first, then other values', () => {
    const groups = groupTasksByStatus([
      workTask({ workTaskId: '1', status: 'Blocked' }),
      workTask({ workTaskId: '2', status: 'To do' }),
      workTask({ workTaskId: '3', status: 'Blocked' }),
    ]);
    expect(groups.map((g) => [g.status, g.tasks.length])).toEqual([['To do', 1], ['Blocked', 2]]);
  });

  it('does not invent empty groups', () => {
    expect(groupTasksByStatus([])).toEqual([]);
  });

  it('labels a blank status instead of inventing one', () => {
    expect(groupTasksByStatus([workTask({ status: '  ' })])[0].status).toBe(UNKNOWN_STATUS);
  });
});

describe('missing and invalid fields', () => {
  it('rejects non-HTTPS and malformed links', () => {
    for (const value of ['', undefined, 'http://example.com', 'javascript:alert(1)', 'https://', 'not a url', 'https://user:pw@example.com']) {
      expect(safeHttpsUrl(value)).toBeNull();
    }
    expect(safeHttpsUrl(' https://drive.google.com/drive/folders/X ')).toBe('https://drive.google.com/drive/folders/X');
  });

  it('formats valid dates and rejects invalid ones', () => {
    expect(formatEventDate('2026-05-14')).toContain('14 May 2026');
    for (const value of ['', undefined, 'undefined', 'null', '2026-02-31', '14/05/2026']) {
      expect(formatEventDate(value)).toBeNull();
    }
  });
});
