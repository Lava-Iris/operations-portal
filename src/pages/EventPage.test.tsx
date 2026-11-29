import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { WorkTaskController } from '../events/workTasks';
import type { Task, WorkTask } from '../types';
import EventPage from './EventPage';
import type { TasksLoad } from './EventPage';

const task = (overrides: Partial<Task> = {}): Task => ({
  taskId: 'TASK-1',
  taskName: 'Intro Workshop',
  status: 'Pending',
  driveUrl: 'https://drive.google.com/drive/folders/DEMO',
  qrUrl: '',
  createdAt: '',
  eventDate: '2026-05-14',
  eventLocation: 'Hall B',
  eventOneLiner: 'A hands-on session.',
  ...overrides,
});

const workTask = (overrides: Partial<WorkTask> = {}): WorkTask => ({
  workTaskId: 'WT-1',
  eventId: 'TASK-1',
  title: 'Book venue',
  description: '',
  assignee: '',
  dueDate: '',
  status: 'To do',
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const controller = (overrides: Partial<WorkTaskController> = {}): WorkTaskController => ({
  tasks: [],
  state: { kind: 'ready' },
  loadedFor: 'TASK-1',
  load: vi.fn(),
  create: vi.fn(async () => ({ ok: true as const })),
  update: vi.fn(async () => ({ ok: true as const })),
  remove: vi.fn(async () => ({ ok: true as const })),
  ...overrides,
});

function renderAt(path: string, tasks: Task[], load: TasksLoad = { kind: 'ready' }, work: WorkTaskController = controller()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<EventPage load={load} onRetry={vi.fn()} tasks={tasks} work={work} />} path="/events/:eventId" />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EventPage', () => {
  it('shows the selected event with its details, resources and grouped tasks', () => {
    renderAt('/events/TASK-1', [task(), task({ taskId: 'TASK-2', taskName: 'Other' })]);
    expect(screen.getByRole('heading', { level: 1, name: 'Intro Workshop' })).toBeInTheDocument();
    expect(screen.getByText('Hall B')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Google Drive folder/ });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.queryByText('Other')).not.toBeInTheDocument();
  });

  it('omits unavailable data without printing undefined or null', () => {
    const { container } = renderAt('/events/TASK-1', [task({ driveUrl: 'http://insecure.example', eventDate: 'garbage', eventLocation: '', eventOneLiner: '' })]);
    expect(screen.queryByRole('link', { name: /Google Drive folder/ })).not.toBeInTheDocument();
    expect(screen.getByText('Google Drive folder: unavailable')).toBeInTheDocument();
    expect(screen.getAllByText('To be confirmed')).toHaveLength(2);
    expect(container.textContent).not.toMatch(/undefined|null|Invalid/);
  });

  it('shows not-found for an unknown event', () => {
    renderAt('/events/nope', [task()]);
    expect(screen.getByRole('heading', { name: 'Event not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/');
  });

  it('shows an error rather than an empty event when loading failed', () => {
    renderAt('/events/TASK-1', [], { kind: 'error', message: 'Could not reach the portal.' });
    expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the portal.');
    expect(screen.queryByText('Event not found')).not.toBeInTheDocument();
  });

  it('announces loading in a live region', () => {
    renderAt('/events/TASK-1', [], { kind: 'loading' });
    expect(screen.getByRole('status')).toHaveTextContent('Loading event');
  });

  it('requests the event\'s work tasks once the event is known', () => {
    const work = controller();
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, work);
    expect(work.load).toHaveBeenCalledWith('TASK-1');
  });

  it('shows an empty state with a create action when the event has no tasks', async () => {
    const work = controller();
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, work);
    expect(screen.getByText(/No tasks have been created/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create the first task' }));
    await userEvent.type(screen.getByLabelText(/Title/), '  Book venue ');
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(work.create).toHaveBeenCalledWith('TASK-1', { title: 'Book venue', description: '', assignee: '', dueDate: '' });
  });

  it('shows only the event\'s own tasks grouped by status, with placeholders for missing details', () => {
    const { container } = renderAt('/events/TASK-1', [task()], { kind: 'ready' }, controller({
      tasks: [
        workTask({ workTaskId: '1', title: 'Mine', status: 'In progress', dueDate: 'garbage' }),
        workTask({ workTaskId: '2', title: 'Done thing', status: 'Done', assignee: 'Aisha', dueDate: '2026-05-01' }),
        workTask({ workTaskId: '3', eventId: 'TASK-2', title: 'Someone else' }),
      ],
    }));
    expect(screen.getByText('Mine')).toBeInTheDocument();
    expect(screen.queryByText('Someone else')).not.toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['In progress (1)', 'Done (1)']);
    expect(screen.getByText('Assignee: Unassigned')).toBeInTheDocument();
    expect(screen.getByText('Assignee: Aisha')).toBeInTheDocument();
    expect(screen.getByText('Due: No due date')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/undefined|null|Invalid/);
  });

  it('shows an error instead of an empty list when work tasks fail to load', async () => {
    const work = controller({ state: { kind: 'error', message: 'Could not load tasks from the sheet database.' } });
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, work);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load tasks from the sheet database.');
    expect(screen.queryByText(/No tasks have been created/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(work.load).toHaveBeenLastCalledWith('TASK-1');
  });

  it('does not show another event\'s empty state while this event is still loading', () => {
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, controller({ loadedFor: 'TASK-2' }));
    expect(screen.getByText('Loading tasks…')).toBeInTheDocument();
    expect(screen.queryByText(/No tasks have been created/)).not.toBeInTheDocument();
  });

  it('changes status through the supported options only', async () => {
    const work = controller({ tasks: [workTask()] });
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, work);
    const select = screen.getByLabelText('Status for Book venue');
    expect(Array.from((select as HTMLSelectElement).options).map((o) => o.value)).toEqual(['To do', 'In progress', 'Done']);
    await userEvent.selectOptions(select, 'Done');
    expect(work.update).toHaveBeenCalledWith('TASK-1', 'WT-1', { status: 'Done' });
  });

  it('edits a task and shows the API error when saving fails', async () => {
    const update = vi.fn(async () => ({ ok: false as const, message: 'Title is required.' }));
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, controller({ tasks: [workTask({ assignee: 'Aisha' })], update }));
    await userEvent.click(screen.getByRole('button', { name: /Edit/ }));
    const assignee = screen.getByLabelText('Assignee');
    expect(assignee).toHaveValue('Aisha');
    await userEvent.clear(assignee);
    await userEvent.type(assignee, 'Mei');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(update).toHaveBeenCalledWith('TASK-1', 'WT-1', { title: 'Book venue', description: '', assignee: 'Mei', dueDate: '' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required.');
  });

  it('requires confirmation before deleting and can be cancelled', async () => {
    const work = controller({ tasks: [workTask()] });
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, work);
    await userEvent.click(screen.getByRole('button', { name: /Delete/ }));
    expect(work.remove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Keep task' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Delete/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(work.remove).toHaveBeenCalledWith('TASK-1', 'WT-1');
  });

  it('shows a delete failure on the task', async () => {
    const remove = vi.fn(async () => ({ ok: false as const, message: 'Could not delete the work task in the sheet database.' }));
    renderAt('/events/TASK-1', [task()], { kind: 'ready' }, controller({ tasks: [workTask()], remove }));
    await userEvent.click(screen.getByRole('button', { name: /Delete/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not delete');
    expect(screen.getByText('Book venue', { selector: 'h4' })).toBeInTheDocument();
  });
});
