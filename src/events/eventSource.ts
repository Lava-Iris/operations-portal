import type { EventSummary, Task } from '../types';

/**
 * The only place that decides how API tasks map to events. The task API has no
 * event identifier, so an event is currently one task row keyed by its taskId.
 * Replace these three functions when a stable eventId or event endpoint exists.
 */

export function toEvent(task: Task): EventSummary | null {
  if (!task.taskId) return null;
  return {
    id: task.taskId,
    name: task.taskName,
    date: task.eventDate,
    location: task.eventLocation,
    description: task.eventOneLiner,
    driveUrl: task.driveUrl,
    createdAt: task.createdAt,
  };
}

export function findEvent(tasks: Task[], eventId: string): EventSummary | null {
  const task = tasks.find((candidate) => candidate.taskId === eventId);
  return task ? toEvent(task) : null;
}

export function tasksForEvent(tasks: Task[], eventId: string): Task[] {
  return tasks.filter((task) => task.taskId === eventId);
}
