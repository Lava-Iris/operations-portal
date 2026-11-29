import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from '../types';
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

function renderAt(path: string, tasks: Task[], load: TasksLoad = { kind: 'ready' }) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<EventPage load={load} onRetry={vi.fn()} tasks={tasks} />} path="/events/:eventId" />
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
    expect(screen.getByRole('heading', { level: 3, name: /Pending/ })).toBeInTheDocument();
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
});
