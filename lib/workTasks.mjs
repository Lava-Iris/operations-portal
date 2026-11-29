import { demoScratchPath, demoWritesSupported, listDemoTasks, readDemoList, writeDemoList } from './demo.mjs';
import { getGoogleClients } from './google.mjs';

const TAB = 'WorkTasks';
const LAST_COLUMN = 'I';
const DEMO_FILE = demoScratchPath('wds-portal-demo-work-tasks.json');

export class StoreError extends Error {
  constructor(message, { status = 502, cause } = {}) {
    super(message, { cause });
    this.status = status;
  }
}

function toRow(task) {
  return [
    task.workTaskId,
    task.eventId,
    task.title,
    task.description,
    task.assignee,
    task.dueDate,
    task.status,
    task.createdAt,
    task.updatedAt,
  ];
}

function fromRow(row) {
  return {
    workTaskId: row[0] || '',
    eventId: row[1] || '',
    title: row[2] || '',
    description: row[3] || '',
    assignee: row[4] || '',
    dueDate: row[5] || '',
    status: row[6] || '',
    createdAt: row[7] || '',
    updatedAt: row[8] || '',
  };
}

function newId() {
  return `WT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function newTask(input) {
  const now = new Date().toISOString();
  return { ...input, workTaskId: newId(), createdAt: now, updatedAt: now };
}

function sheetsStore() {
  const spreadsheetId = () => process.env.GOOGLE_SHEET_ID;

  async function call(action, operation) {
    try {
      return await operation(getGoogleClients().sheets);
    } catch (error) {
      console.error(`work-tasks: ${action} failed:`, error.message);
      throw new StoreError(`Could not ${action} in the sheet database.`, { cause: error });
    }
  }

  async function readAll(sheets) {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: spreadsheetId(),
      range: `${TAB}!A2:${LAST_COLUMN}`,
    });
    return (response.data.values ?? []).map(fromRow);
  }

  const rowRange = (index) => `${TAB}!A${index + 2}:${LAST_COLUMN}${index + 2}`;

  return {
    async eventExists(eventId) {
      return call('check the event', async (sheets) => {
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: spreadsheetId(),
          range: 'Tasks!A2:A',
        });
        return (response.data.values ?? []).some((row) => row[0] === eventId);
      });
    },

    async list(eventId) {
      return call('load work tasks', async (sheets) =>
        (await readAll(sheets)).filter((task) => task.workTaskId && task.eventId === eventId));
    },

    async create(input) {
      const task = newTask(input);
      await call('save the work task', (sheets) =>
        sheets.spreadsheets.values.append({
          spreadsheetId: spreadsheetId(),
          range: `${TAB}!A:${LAST_COLUMN}`,
          valueInputOption: 'RAW',
          requestBody: { values: [toRow(task)] },
        }));
      return task;
    },

    async update(id, changes) {
      return call('update the work task', async (sheets) => {
        const all = await readAll(sheets);
        const index = all.findIndex((task) => task.workTaskId === id);
        if (index === -1) return null;
        const task = { ...all[index], ...changes, updatedAt: new Date().toISOString() };
        await sheets.spreadsheets.values.update({
          spreadsheetId: spreadsheetId(),
          range: rowRange(index),
          valueInputOption: 'RAW',
          requestBody: { values: [toRow(task)] },
        });
        return task;
      });
    },

    async remove(id) {
      return call('delete the work task', async (sheets) => {
        const all = await readAll(sheets);
        const index = all.findIndex((task) => task.workTaskId === id);
        if (index === -1) return false;
        await sheets.spreadsheets.values.clear({
          spreadsheetId: spreadsheetId(),
          range: rowRange(index),
        });
        return true;
      });
    },
  };
}

function demoStore() {
  function write(list) {
    if (!demoWritesSupported()) {
      throw new StoreError(
        'Demo mode: this shared demo is read-only, so work tasks cannot be changed. Nothing was written to Google or Telegram.',
        { status: 403 },
      );
    }
    if (!writeDemoList(DEMO_FILE, list)) {
      throw new StoreError('Could not save the demo work task.', { status: 500 });
    }
  }

  const readAll = () => readDemoList(DEMO_FILE);

  return {
    async eventExists(eventId) {
      return listDemoTasks().some((task) => task.taskId === eventId);
    },

    async list(eventId) {
      return readAll().filter((task) => task.eventId === eventId);
    },

    async create(input) {
      const task = newTask(input);
      write([...readAll(), task]);
      return task;
    },

    async update(id, changes) {
      const all = readAll();
      const index = all.findIndex((task) => task.workTaskId === id);
      if (index === -1) return null;
      const task = { ...all[index], ...changes, updatedAt: new Date().toISOString() };
      all[index] = task;
      write(all);
      return task;
    },

    async remove(id) {
      const all = readAll();
      const remaining = all.filter((task) => task.workTaskId !== id);
      if (remaining.length === all.length) return false;
      write(remaining);
      return true;
    },
  };
}

export function createWorkTaskStore({ demo }) {
  return demo ? demoStore() : sheetsStore();
}
