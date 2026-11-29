import { useState } from 'react';
import type { FormEvent } from 'react';
import type { MutationResult } from '../events/workTasks';
import type { WorkTaskInput } from '../types';

const field = 'w-full rounded-[9px] border border-[#ced8d1] bg-[#fbfcfa] px-[13px] py-[11px] text-[#17201b] outline-none transition focus:border-[#517d3d] focus:shadow-[0_0_0_3px_rgba(81,125,61,.13)]';
const label = 'mb-[7px] block text-[.84rem] font-bold';

interface WorkTaskFormProps {
  idPrefix: string;
  initial?: WorkTaskInput;
  submitLabel: string;
  onSubmit: (input: WorkTaskInput) => Promise<MutationResult>;
  onCancel: () => void;
}

const blank: WorkTaskInput = { title: '', description: '', assignee: '', dueDate: '' };

export default function WorkTaskForm({ idPrefix, initial = blank, submitLabel, onSubmit, onCancel }: WorkTaskFormProps) {
  const [input, setInput] = useState<WorkTaskInput>(initial);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (name: keyof WorkTaskInput, value: string) => setInput((current) => ({ ...current, [name]: value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await onSubmit({
      title: input.title.trim(),
      description: input.description.trim(),
      assignee: input.assignee.trim(),
      dueDate: input.dueDate,
    });
    setSubmitting(false);
    if (!result.ok) setError(result.message);
  }

  return (
    <form className="grid gap-[14px]" onSubmit={handleSubmit}>
      <div>
        <label className={label} htmlFor={`${idPrefix}-title`}>Title <span className="text-[#b34a3e]">*</span></label>
        <input className={field} id={`${idPrefix}-title`} maxLength={120} onChange={(event) => set('title', event.target.value)} required value={input.title} />
      </div>
      <div>
        <label className={label} htmlFor={`${idPrefix}-description`}>Description</label>
        <textarea className={field} id={`${idPrefix}-description`} maxLength={1000} onChange={(event) => set('description', event.target.value)} rows={3} value={input.description} />
      </div>
      <div className="grid grid-cols-2 gap-[14px] max-[600px]:grid-cols-1">
        <div>
          <label className={label} htmlFor={`${idPrefix}-assignee`}>Assignee</label>
          <input className={field} id={`${idPrefix}-assignee`} maxLength={80} onChange={(event) => set('assignee', event.target.value)} value={input.assignee} />
        </div>
        <div>
          <label className={label} htmlFor={`${idPrefix}-due`}>Due date</label>
          <input className={field} id={`${idPrefix}-due`} onChange={(event) => set('dueDate', event.target.value)} type="date" value={input.dueDate} />
        </div>
      </div>
      {error && <p className="m-0 text-sm text-[#a43b32]" role="alert">{error}</p>}
      <div className="flex gap-3">
        <button className="rounded-[9px] bg-[#295b43] px-4 py-2.5 font-bold text-white hover:bg-[#183d2e] disabled:cursor-wait disabled:bg-[#94a49a]" disabled={submitting} type="submit">{submitLabel}</button>
        <button className="rounded-[9px] border border-[#ced8d1] bg-white px-4 py-2.5 font-bold text-[#295b43] hover:bg-[#edf4e6]" onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  );
}
