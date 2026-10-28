## Context

The `Tasks` sheet holds event records under task-named fields. Its first column,
`taskId` (`TASK-<epoch-millis>`), is generated once at creation and never edited,
so it survives renames. There is no separate event entity, role model or approved
work-task schema.

## Decisions

- **Stable event ID.** The `taskId` of the event row is the event ID. Work tasks
  store it in `eventId` and are matched by exact equality only; names, titles and
  prefixes are never compared. `src/events/eventSource.ts` remains the one place
  that decides how an API row becomes an event.
- **Persistence.** A `WorkTasks` tab in the existing spreadsheet, columns A to I:
  `workTaskId`, `eventId`, `title`, `description`, `assignee`, `dueDate`, `status`,
  `createdAt`, `updatedAt`. Writes use `RAW` so input is never evaluated as a
  formula. All access is in `lib/workTasks.mjs`; the function and the validators
  know nothing about Sheets, so another store can replace it.
- **Updates and deletes** locate the row by `workTaskId`. Deletion clears the row
  rather than removing it, so concurrent requests cannot shift each other's row
  numbers; blank rows are ignored on read.
- **Fields.** `title` is required (120 characters); `description` (1000),
  `assignee` (80, free text) and `dueDate` (`YYYY-MM-DD`) are optional.
- **Statuses.** `To do`, `In progress`, `Done`; new tasks start at `To do`. The
  API rejects any other value. A stored value outside the set is shown in its own
  group and can be moved to a supported status.
- **Authorisation.** The portal has one shared password and no roles, so any
  authenticated organiser may perform every operation.
- **Event existence.** Creating a task for an `eventId` not present on `Tasks`
  returns `404`.
- **Demo mode.** Work tasks live in a scratch file in the system temp directory,
  separate from the demo event store, and are writable only under `netlify dev`,
  as for demo events. Elsewhere mutations return `403` with an explanatory message.
- **Frontend.** `PortalApp` owns work-task state and the create, update and delete
  handlers; each mutation reloads the event's list from the API. `401` clears the
  session and returns to the gate; any other failure is shown as an error and the
  session is kept.
