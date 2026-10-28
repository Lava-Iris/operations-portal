export interface Task {
  taskId: string;
  taskName: string;
  status: string;
  driveUrl: string;
  qrUrl: string;
  createdAt: string;
  eventDate: string;
  eventLocation: string;
  eventOneLiner: string;
}

export interface TaskInput {
  taskName: string;
  formUrl: string;
  eventDate: string;
  eventLocation: string;
  eventOneLiner: string;
}

export interface ApiResponse {
  status: 'success' | 'error';
  message?: string;
}

export type FormStatus = { kind: 'success' | 'error'; message: string } | null;

export interface TasksResponse extends ApiResponse {
  tasks?: Task[];
}

export interface EventSummary {
  id: string;
  name: string;
  date: string;
  location: string;
  description: string;
  driveUrl: string;
  createdAt: string;
}

export const WORK_TASK_STATUSES = ['To do', 'In progress', 'Done'] as const;

export interface WorkTask {
  workTaskId: string;
  eventId: string;
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkTaskInput {
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
}

export type WorkTaskChanges = Partial<WorkTaskInput & { status: string }>;

export interface WorkTasksResponse extends ApiResponse {
  workTasks?: WorkTask[];
}

export interface WorkTaskResponse extends ApiResponse {
  workTask?: WorkTask;
}

export interface TaskStatusGroupData {
  status: string;
  tasks: WorkTask[];
}
