import { formatEventDate } from '../lib/formatDate';
import type { Task } from '../types';
import { UNKNOWN_STATUS } from '../events/groupTasks';

export default function EventTaskCard({ task }: { task: Task }) {
  const date = formatEventDate(task.eventDate);
  const status = task.status?.trim() || UNKNOWN_STATUS;

  return (
    <li className="rounded-xl border border-[#dce3de] bg-[#fbfcfa] p-[18px]">
      <p className="m-0 mb-2 text-[.72rem] font-extrabold tracking-[.06em] text-[#476b26] uppercase">Status: {status}</p>
      <h4 className="m-0 mb-2 text-[1.05rem] font-bold">{task.taskName || 'Untitled task'}</h4>
      {task.eventOneLiner && <p className="m-0 mb-2 text-[.86rem] text-[#5c6961]">{task.eventOneLiner}</p>}
      {date && <p className="m-0 text-[.84rem] text-[#5c6961]">Date: {date}</p>}
    </li>
  );
}
