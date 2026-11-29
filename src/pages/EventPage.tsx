import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import EventDetail, { EventPageShell } from '../components/EventDetail';
import { findEvent } from '../events/eventSource';
import type { WorkTaskController } from '../events/workTasks';
import type { Task } from '../types';

export type TasksLoad = { kind: 'loading' } | { kind: 'ready' } | { kind: 'error'; message: string };

interface EventPageProps {
  tasks: Task[];
  load: TasksLoad;
  onRetry: () => void;
  work: WorkTaskController;
}

const panel = 'rounded-[18px] border border-[#304537]/[.12] bg-white/[.94] p-7 shadow-[0_18px_50px_rgba(31,50,38,.07)]';

export default function EventPage({ tasks, load, onRetry, work }: EventPageProps) {
  const { eventId = '' } = useParams();
  const event = load.kind === 'ready' ? findEvent(tasks, eventId) : null;
  const loadWork = work.load;
  const eventFound = event !== null;

  useEffect(() => {
    if (eventFound) loadWork(eventId);
  }, [eventFound, eventId, loadWork]);

  if (load.kind === 'loading') {
    return (
      <EventPageShell>
        <section aria-live="polite" className={panel} role="status">Loading event…</section>
      </EventPageShell>
    );
  }

  if (load.kind === 'error') {
    return (
      <EventPageShell>
        <section className={panel}>
          <h1 className="mb-3 text-[1.4rem] font-bold">Could not load this event</h1>
          <p className="mb-4 text-[#a43b32]" role="alert">{load.message}</p>
          <button className="rounded-[9px] bg-[#295b43] px-4 py-3 font-bold text-white hover:bg-[#183d2e]" onClick={onRetry} type="button">Try again</button>
        </section>
      </EventPageShell>
    );
  }

  if (!event) {
    return (
      <EventPageShell>
        <section className={panel}>
          <h1 className="mb-3 text-[1.4rem] font-bold">Event not found</h1>
          <p className="m-0 text-[#5c6961]">No event matches this link. It may have been removed, or the link may be wrong.</p>
        </section>
      </EventPageShell>
    );
  }

  return <EventDetail event={event} work={work} />;
}
