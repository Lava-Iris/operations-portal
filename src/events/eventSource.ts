import type { EventSummary, Task } from '../types';

/**
 * The only place that decides how API rows map to events. The task API has no
 * separate event identifier, so an event is one row keyed by its immutable
 * taskId, and that value is the stable event ID that work tasks reference.
 * Replace these functions when a dedicated event endpoint exists.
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
