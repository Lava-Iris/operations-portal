import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { groupTasksByStatus } from '../events/groupTasks';
import { workTasksForEvent } from '../events/workTasks';
import type { WorkTaskController, WorkTasksState } from '../events/workTasks';
import { formatEventDate } from '../lib/formatDate';
import type { EventSummary } from '../types';
import EventResources from './EventResources';
import TaskStatusGroup from './TaskStatusGroup';
import WorkTaskForm from './WorkTaskForm';

const card = 'mb-5 rounded-[18px] border border-[#304537]/[.12] bg-white/[.94] p-7 shadow-[0_18px_50px_rgba(31,50,38,.07)] max-[600px]:rounded-[14px] max-[600px]:p-[22px]';
const backLink = 'rounded-[9px] border border-[#ced8d1] bg-white px-3 py-2 text-[.9rem] font-bold text-[#295b43] no-underline hover:bg-[#edf4e6]';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="mb-0.5 text-[.7rem] font-bold text-[#243129] uppercase">{label}</dt>
      <dd className="m-0 text-[.92rem] text-[#5c6961]">{value}</dd>
    </div>
  );
}

export function EventPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-[min(100%-2rem,760px)] py-12 pb-[72px] max-[600px]:pt-[22px]">
      <nav aria-label="Event navigation" className="mb-5 flex flex-wrap gap-3">
        <Link className={backLink} to="/">Back to dashboard</Link>
        <Link className={backLink} to="/#events">Back to events list</Link>
      </nav>
      {children}
    </main>
  );
}

const primaryButton = 'rounded-[9px] bg-[#295b43] px-4 py-2.5 font-bold text-white hover:bg-[#183d2e]';

function WorkTaskSection({ eventId, work }: { eventId: string; work: WorkTaskController }) {
  const [creating, setCreating] = useState(false);
  const state: WorkTasksState = work.loadedFor === eventId ? work.state : { kind: 'loading' };
  const groups = groupTasksByStatus(workTasksForEvent(work.tasks, eventId));
  const onUpdate = (workTaskId: string, changes: Parameters<WorkTaskController['update']>[2]) => work.update(eventId, workTaskId, changes);
  const onDelete = (workTaskId: string) => work.remove(eventId, workTaskId);

  return (
    <section aria-labelledby="event-tasks-heading" className={card}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-[1.2rem] font-bold" id="event-tasks-heading">Tasks</h2>
        {!creating && state.kind === 'ready' && <button className={primaryButton} onClick={() => setCreating(true)} type="button">Add task</button>}
      </div>

      {creating && (
        <div className="mb-5 rounded-xl border border-[#dce3de] bg-[#fbfcfa] p-[18px]">
          <WorkTaskForm
            idPrefix="new-task"
            onCancel={() => setCreating(false)}
            onSubmit={async (input) => {
              const result = await work.create(eventId, input);
              if (result.ok) setCreating(false);
              return result;
            }}
            submitLabel="Create task"
          />
        </div>
      )}

      {state.kind === 'loading' && <p aria-live="polite" className="m-0 text-[#5c6961]" role="status">Loading tasks…</p>}

      {state.kind === 'error' && (
        <div>
          <p className="mb-3 text-[#a43b32]" role="alert">{state.message}</p>
          <button className={primaryButton} onClick={() => work.load(eventId)} type="button">Try again</button>
        </div>
      )}

      {state.kind === 'ready' && groups.length === 0 && !creating && (
        <div className="rounded-xl border border-dashed border-[#c8d4cc] p-7 text-center text-[#718078]">
          <p className="m-0 mb-3">No tasks have been created for this event yet.</p>
          <button className={primaryButton} onClick={() => setCreating(true)} type="button">Create the first task</button>
        </div>
      )}

      {state.kind === 'ready' && groups.map((group) => (
        <TaskStatusGroup group={group} key={group.status} onDelete={onDelete} onUpdate={onUpdate} />
      ))}
    </section>
  );
}

export default function EventDetail({ event, work }: { event: EventSummary; work: WorkTaskController }) {
  const date = formatEventDate(event.date);

  return (
    <EventPageShell>
      <article className={card}>
        <h1 className="mb-4 text-[1.7rem] leading-tight font-bold sm:text-[2rem]">{event.name || 'Untitled event'}</h1>
        <dl className="m-0 grid grid-cols-2 gap-x-5 gap-y-3 max-[600px]:grid-cols-1">
          <Detail label="Date" value={date ?? 'To be confirmed'} />
          <Detail label="Venue" value={event.location || 'To be confirmed'} />
        </dl>
        {event.description && (
          <>
            <h2 className="mt-6 mb-2 text-[1.2rem] font-bold">About</h2>
            <p className="m-0 text-[.92rem] leading-relaxed text-[#5c6961]">{event.description}</p>
          </>
        )}
      </article>

      <EventResources driveUrl={event.driveUrl} />

      <WorkTaskSection eventId={event.id} work={work} />
    </EventPageShell>
  );
}
