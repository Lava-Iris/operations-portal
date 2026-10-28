import type { Task, TaskStatusGroupData } from '../types';

export const UNKNOWN_STATUS = 'Status unavailable';

export function groupTasksByStatus(tasks: Task[]): TaskStatusGroupData[] {
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const status = task.status?.trim() || UNKNOWN_STATUS;
    const bucket = groups.get(status);
    if (bucket) bucket.push(task);
    else groups.set(status, [task]);
  }
  return [...groups].map(([status, grouped]) => ({ status, tasks: grouped }));
}
