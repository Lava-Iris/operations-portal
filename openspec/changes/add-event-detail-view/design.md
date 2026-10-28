## Context

`GET /api/tasks` returns rows with `taskId`, `taskName`, `status`, `driveUrl`,
`qrUrl`, `createdAt`, `eventDate`, `eventLocation` and `eventOneLiner`. There is no
event entity, no event identifier, no task-to-event relation, and no assignee, due
date, lead, speaker, format, time or registration field.

## Decisions

- **Event identity is isolated in `src/events/eventSource.ts`.** It exports
  `toEvent`, `findEvent` and `tasksForEvent`; nothing else knows how tasks relate
  to events. Today an event is one task row keyed by `taskId`, and its tasks are
  the rows with that same `taskId`. Grouping by name or any other display value is
  deliberately not used. A stable `eventId` or an event endpoint replaces this file
  only.
- **Status groups come from the data.** `groupTasksByStatus` creates one group per
  distinct `status` value in order of first appearance. A blank status is labelled
  "Status unavailable". No status names are predefined.
- **Fields the API lacks are not shown.** Event lead, speakers, format, time, task
  assignee, task due date and registration link are absent. Date and venue show
  "To be confirmed" when empty or invalid.
- **Links.** `safeHttpsUrl` accepts only absolute `https:` URLs with a host and no
  embedded credentials. The Drive URL is used exactly as returned; `qrUrl` is not
  treated as a registration link.
- **Routing and session.** The session check runs once at startup. Navigating
  between routes does not refetch. A deep link visited while locked is kept in
  router state and restored after unlock. A `401` clears the password and returns
  to the gate; other failures keep it.
