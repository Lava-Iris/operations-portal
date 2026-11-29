import { useId } from 'react';
import type { TaskStatusGroupData } from '../types';
import EventTaskCard from './EventTaskCard';

export default function TaskStatusGroup({ group }: { group: TaskStatusGroupData }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mb-5 last:mb-0">
      <h3 className="mb-3 text-[.95rem] font-bold" id={headingId}>
        {group.status} <span className="font-normal text-[#5c6961]">({group.tasks.length})</span>
      </h3>
      <ul className="m-0 grid list-none gap-3 p-0">
        {group.tasks.map((task) => <EventTaskCard key={task.taskId} task={task} />)}
      </ul>
    </section>
  );
}
