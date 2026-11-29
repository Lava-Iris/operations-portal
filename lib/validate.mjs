// Input validation. Every field is length-capped so a caller cannot push
// megabytes into the Sheet or a Drive folder name.

const LIMITS = {
  taskName: 120,
  formUrl: 500,
  eventLocation: 120,
  eventOneLiner: 280,
  eventId: 64,
  workTaskId: 64,
  title: 120,
  description: 1000,
  assignee: 80,
};

export const WORK_TASK_STATUSES = ['To do', 'In progress', 'Done'];
export const DEFAULT_WORK_TASK_STATUS = WORK_TASK_STATUSES[0];

class ValidationError extends Error {}

/** Rejects non-strings outright — a JSON object or array here would corrupt the Sheet row. */
function asString(value, field) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new ValidationError(`${field} must be a string.`);
  }
  // Strip control characters, which have no legitimate use in these fields
  // and can be used to forge line breaks in the Telegram message.
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function capped(value, field) {
  const str = asString(value, field);
  if (str.length > LIMITS[field]) {
    throw new ValidationError(`${field} must be ${LIMITS[field]} characters or fewer.`);
  }
  return str;
}

/** Only http(s) URLs — blocks javascript:, data:, and file: schemes. */
function optionalHttpUrl(value, field) {
  const str = capped(value, field);
  if (!str) return '';

  let parsed;
  try {
    parsed = new URL(str);
  } catch {
    throw new ValidationError(`${field} must be a valid URL.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError(`${field} must start with http:// or https://.`);
  }

  return parsed.toString();
}

function optionalDate(value, field) {
  const str = asString(value, field);
  if (!str) return '';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    throw new ValidationError(`${field} must be in YYYY-MM-DD format.`);
  }

  const parsed = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(str)) {
    throw new ValidationError(`${field} is not a real date.`);
  }

  return str;
}

/**
 * Validates a create-task payload.
 * Returns { ok: true, value } or { ok: false, message }.
 */
export function validateTaskInput(body) {
  try {
    const taskName = capped(body.taskName, 'taskName');

    if (!taskName) {
      return { ok: false, message: 'Task name is required.' };
    }

    return {
      ok: true,
      value: {
        taskName,
        formUrl: optionalHttpUrl(body.formUrl, 'formUrl'),
        eventDate: optionalDate(body.eventDate, 'eventDate'),
        eventLocation: capped(body.eventLocation, 'eventLocation'),
        eventOneLiner: capped(body.eventOneLiner, 'eventOneLiner'),
      },
    };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

function requiredId(value, field, label) {
  const id = capped(value, field);
  if (!id) throw new ValidationError(`${label} is required.`);
  return id;
}

function workTaskStatus(value) {
  const status = asString(value, 'status');
  if (!WORK_TASK_STATUSES.includes(status)) {
    throw new ValidationError(`status must be one of: ${WORK_TASK_STATUSES.join(', ')}.`);
  }
  return status;
}

function guard(build) {
  try {
    return { ok: true, value: build() };
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, message: error.message };
    throw error;
  }
}

/** Validates a create work-task payload. Returns { ok: true, value } or { ok: false, message }. */
export function validateWorkTaskCreate(body) {
  return guard(() => {
    const title = capped(body.title, 'title');
    if (!title) throw new ValidationError('Title is required.');

    return {
      eventId: requiredId(body.eventId, 'eventId', 'Event ID'),
      title,
      description: capped(body.description, 'description'),
      assignee: capped(body.assignee, 'assignee'),
      dueDate: optionalDate(body.dueDate, 'dueDate'),
      status: body.status === undefined ? DEFAULT_WORK_TASK_STATUS : workTaskStatus(body.status),
    };
  });
}

/**
 * Validates a partial work-task update. Only supplied fields are returned; the
 * event a task belongs to cannot be changed.
 */
export function validateWorkTaskUpdate(body) {
  return guard(() => {
    const id = requiredId(body.workTaskId, 'workTaskId', 'Work task ID');
    const changes = {};

    if (body.title !== undefined) {
      changes.title = capped(body.title, 'title');
      if (!changes.title) throw new ValidationError('Title is required.');
    }
    if (body.description !== undefined) changes.description = capped(body.description, 'description');
    if (body.assignee !== undefined) changes.assignee = capped(body.assignee, 'assignee');
    if (body.dueDate !== undefined) changes.dueDate = optionalDate(body.dueDate, 'dueDate');
    if (body.status !== undefined) changes.status = workTaskStatus(body.status);

    if (Object.keys(changes).length === 0) throw new ValidationError('No changes supplied.');

    return { id, changes };
  });
}

/** Validates an identifier taken from a query string. */
export function validateWorkTaskId(value) {
  return guard(() => requiredId(value, 'workTaskId', 'Work task ID'));
}

export function validateEventId(value) {
  return guard(() => requiredId(value, 'eventId', 'Event ID'));
}
