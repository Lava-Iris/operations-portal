import { useState } from 'react';
import type { MutationResult } from '../events/workTasks';
import { formatEventDate } from '../lib/formatDate';
import { WORK_TASK_STATUSES } from '../types';
import type { WorkTask, WorkTaskChanges, WorkTaskInput } from '../types';
import { UNKNOWN_STATUS } from '../events/groupTasks';
import WorkTaskForm from './WorkTaskForm';

interface EventTaskCardProps {
  task: WorkTask;
  onUpdate: (workTaskId: string, changes: WorkTaskChanges) => Promise<MutationResult>;
  onDelete: (workTaskId: string) => Promise<MutationResult>;
}

const smallButton = 'rounded-[9px] border border-[#ced8d1] bg-white px-3 py-1.5 text-[.84rem] font-bold text-[#295b43] hover:bg-[#edf4e6] disabled:cursor-wait disabled:opacity-60';

export default function EventTaskCard({ task, onUpdate, onDelete }: EventTaskCardProps) {
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm-delete'>('view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const title = task.title || 'Untitled task';
  const due = formatEventDate(task.dueDate);
  const status = task.status?.trim() || '';
  const knownStatus = (WORK_TASK_STATUSES as readonly string[]).includes(status);

  async function run(action: () => Promise<MutationResult>) {
    setBusy(true);
    setError('');
    const result = await action();
    setBusy(false);
    if (!result.ok) setError(result.message);
    return result.ok;
  }

  if (mode === 'edit') {
    const initial: WorkTaskInput = { title: task.title, description: task.description, assignee: task.assignee, dueDate: task.dueDate };
    return (
      <li className="rounded-xl border border-[#dce3de] bg-[#fbfcfa] p-[18px]">
        <WorkTaskForm
          idPrefix={`edit-${task.workTaskId}`}
          initial={initial}
          onCancel={() => setMode('view')}
          onSubmit={async (input) => {
            const result = await onUpdate(task.workTaskId, input);
            if (result.ok) setMode('view');
            return result;
          }}
          submitLabel="Save changes"
        />
      </li>
    );
  }

  return (
    <li className="rounded-xl border border-[#dce3de] bg-[#fbfcfa] p-[18px]">
      <h4 className="m-0 mb-2 text-[1.05rem] font-bold">{title}</h4>
      {task.description && <p className="m-0 mb-2 text-[.86rem] whitespace-pre-line text-[#5c6961]">{task.description}</p>}
      <p className="m-0 mb-1 text-[.84rem] text-[#5c6961]">Assignee: {task.assignee || 'Unassigned'}</p>
      <p className="m-0 mb-3 text-[.84rem] text-[#5c6961]">Due: {due ?? 'No due date'}</p>

      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="text-[.84rem] font-bold">Status</span>
        <select
          aria-label={`Status for ${title}`}
          className="rounded-[9px] border border-[#ced8d1] bg-white px-2 py-1.5 text-[.84rem]"
          disabled={busy}
          onChange={(event) => void run(() => onUpdate(task.workTaskId, { status: event.target.value }))}
          value={knownStatus ? status : ''}
        >
          {!knownStatus && <option disabled value="">{status || UNKNOWN_STATUS}</option>}
          {WORK_TASK_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <button aria-label={`Edit ${title}`} className={smallButton} disabled={busy} onClick={() => setMode('edit')} type="button">Edit</button>
        <button aria-label={`Delete ${title}`} className={smallButton} disabled={busy} onClick={() => setMode('confirm-delete')} type="button">Delete</button>
      </div>

      {mode === 'confirm-delete' && (
        <div className="mt-3 rounded-[9px] border border-[#e3b9b3] bg-[#fdf3f1] p-3" role="alertdialog" aria-label={`Confirm deleting ${title}`}>
          <p className="m-0 mb-3 text-[.86rem]">Delete &ldquo;{title}&rdquo;? This removes it from the event and cannot be undone.</p>
          <div className="flex gap-3">
            <button
              className="rounded-[9px] bg-[#a43b32] px-3 py-1.5 text-[.84rem] font-bold text-white hover:bg-[#832e27] disabled:cursor-wait disabled:opacity-60"
              disabled={busy}
              onClick={() => void run(() => onDelete(task.workTaskId))}
              type="button"
            >
              Confirm delete
            </button>
            <button className={smallButton} disabled={busy} onClick={() => setMode('view')} type="button">Keep task</button>
          </div>
        </div>
      )}

      {error && <p className="m-0 mt-3 text-sm text-[#a43b32]" role="alert">{error}</p>}
    </li>
  );
}
