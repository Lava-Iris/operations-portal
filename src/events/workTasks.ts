import type { WorkTask, WorkTaskChanges, WorkTaskInput } from '../types';

export function workTasksForEvent(workTasks: WorkTask[], eventId: string): WorkTask[] {
  return workTasks.filter((task) => task.eventId === eventId);
}

export type MutationResult = { ok: true } | { ok: false; message: string };

export type WorkTasksState =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string };

export interface WorkTaskController {
  tasks: WorkTask[];
  state: WorkTasksState;
  loadedFor: string | null;
  load: (eventId: string) => void;
  create: (eventId: string, input: WorkTaskInput) => Promise<MutationResult>;
  update: (eventId: string, workTaskId: string, changes: WorkTaskChanges) => Promise<MutationResult>;
  remove: (eventId: string, workTaskId: string) => Promise<MutationResult>;
}
