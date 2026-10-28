import { describe, expect, it } from 'vitest';
import { findEvent, tasksForEvent } from './eventSource';
import { groupTasksByStatus, UNKNOWN_STATUS } from './groupTasks';
import { formatEventDate } from '../lib/formatDate';
import { safeHttpsUrl } from '../lib/safeUrl';
import type { Task } from '../types';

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

describe('event selection', () => {
  const tasks = [task({ taskId: 'A', taskName: 'Same name' }), task({ taskId: 'B', taskName: 'Same name' })];

  it('selects by id even when display values collide', () => {
    expect(findEvent(tasks, 'B')?.id).toBe('B');
    expect(tasksForEvent(tasks, 'B')).toEqual([tasks[1]]);
  });

  it('returns null for an unknown event', () => {
    expect(findEvent(tasks, 'missing')).toBeNull();
    expect(tasksForEvent(tasks, 'missing')).toEqual([]);
  });

  it('cannot select a task without an id', () => {
    expect(findEvent([task({ taskId: '' })], '')).toBeNull();
  });
});

describe('task grouping', () => {
  it('groups by the actual status values in first-seen order', () => {
    const groups = groupTasksByStatus([
      task({ taskId: '1', status: 'Blocked' }),
      task({ taskId: '2', status: 'Pending' }),
      task({ taskId: '3', status: 'Blocked' }),
    ]);
    expect(groups.map((g) => [g.status, g.tasks.length])).toEqual([['Blocked', 2], ['Pending', 1]]);
  });

  it('does not invent empty groups', () => {
    expect(groupTasksByStatus([])).toEqual([]);
  });

  it('labels a blank status instead of inventing one', () => {
    expect(groupTasksByStatus([task({ status: '  ' })])[0].status).toBe(UNKNOWN_STATUS);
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
