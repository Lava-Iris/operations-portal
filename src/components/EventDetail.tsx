import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { tasksForEvent } from '../events/eventSource';
import { groupTasksByStatus } from '../events/groupTasks';
import { formatEventDate } from '../lib/formatDate';
import type { EventSummary, Task } from '../types';
import EventResources from './EventResources';
import TaskStatusGroup from './TaskStatusGroup';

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

export default function EventDetail({ event, tasks }: { event: EventSummary; tasks: Task[] }) {
  const date = formatEventDate(event.date);
  const groups = groupTasksByStatus(tasksForEvent(tasks, event.id));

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

      <section aria-labelledby="event-tasks-heading" className={card}>
        <h2 className="mb-4 text-[1.2rem] font-bold" id="event-tasks-heading">Tasks</h2>
        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#c8d4cc] p-7 text-center text-[#718078]">No tasks have been recorded for this event yet.</p>
        ) : (
          groups.map((group) => <TaskStatusGroup group={group} key={group.status} />)
        )}
      </section>
    </EventPageShell>
  );
}
