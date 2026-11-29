## Why

Organisers and volunteers have no single place to see one event: its details,
resources and tasks. They scan the full task list and piece the picture together
by hand.

## What Changes

- Add a read-only single-event route at `/events/:eventId`, reachable from each
  dashboard card, with a path back to the dashboard and the events list.
- Show the event name, date, venue and description, a Resources section, and the
  event's tasks grouped by the status values the API returns.
- Render only valid HTTPS links, and omit or label anything the API does not supply.
- Return a deep-linked visitor to the requested event after the password gate.
- Add a Vitest and Testing Library harness (`npm test`).

No API, backend or Sheet change is part of this proposal.
