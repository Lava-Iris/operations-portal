import type { TaskStatusGroupData, WorkTask } from '../types';
import { WORK_TASK_STATUSES } from '../types';

export const UNKNOWN_STATUS = 'Status unavailable';

export function groupTasksByStatus(tasks: WorkTask[]): TaskStatusGroupData[] {
  const groups = new Map<string, WorkTask[]>();
  for (const task of tasks) {
    const status = task.status?.trim() || UNKNOWN_STATUS;
    const bucket = groups.get(status);
    if (bucket) bucket.push(task);
    else groups.set(status, [task]);
  }
  return [...groups]
    .map(([status, grouped]) => ({ status, tasks: grouped }))
    .sort((a, b) => rank(a.status) - rank(b.status));
}

function rank(status: string): number {
  const index = (WORK_TASK_STATUSES as readonly string[]).indexOf(status);
  return index === -1 ? WORK_TASK_STATUSES.length : index;
}
