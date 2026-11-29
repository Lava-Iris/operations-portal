import { useId } from 'react';
import type { MutationResult } from '../events/workTasks';
import type { TaskStatusGroupData, WorkTaskChanges } from '../types';
import EventTaskCard from './EventTaskCard';

interface TaskStatusGroupProps {
  group: TaskStatusGroupData;
  onUpdate: (workTaskId: string, changes: WorkTaskChanges) => Promise<MutationResult>;
  onDelete: (workTaskId: string) => Promise<MutationResult>;
}

export default function TaskStatusGroup({ group, onUpdate, onDelete }: TaskStatusGroupProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mb-5 last:mb-0">
      <h3 className="mb-3 text-[.95rem] font-bold" id={headingId}>
        {group.status} <span className="font-normal text-[#5c6961]">({group.tasks.length})</span>
      </h3>
      <ul className="m-0 grid list-none gap-3 p-0">
        {group.tasks.map((task) => <EventTaskCard key={task.workTaskId} onDelete={onDelete} onUpdate={onUpdate} task={task} />)}
      </ul>
    </section>
  );
}
