## ADDED Requirements

### Requirement: Work Task Storage

The system SHALL persist each work task as one row on the `WorkTasks` tab across
columns A through I in the order `workTaskId`, `eventId`, `title`, `description`,
`assignee`, `dueDate`, `status`, `createdAt`, `updatedAt`, written with `RAW`
value interpretation. `eventId` SHALL equal the `taskId` of an event on the
`Tasks` tab.

#### Scenario: Task is created

- **WHEN** a valid work task is created for an existing event
- **THEN** one row is appended to `WorkTasks!A:I` carrying that event's ID and the
  status `To do`

#### Scenario: Unknown event

- **WHEN** a work task is created for an `eventId` not on the `Tasks` tab
- **THEN** the API returns `404` and writes nothing

### Requirement: Work Task API

The system SHALL expose `/api/work-tasks`, protected by the same password check as
the other endpoints: `GET ?eventId=` lists that event's tasks, `POST` creates,
`PATCH` updates by `workTaskId`, and `DELETE ?id=` removes one. Responses SHALL
use the `{ status, ... }` envelope.

#### Scenario: Event association

- **WHEN** tasks are listed for an event
- **THEN** only rows whose `eventId` equals the requested value exactly are returned

#### Scenario: Validation

- **WHEN** a create or update has no title, an over-long value, a non-string value,
  an impossible date, or a status other than `To do`, `In progress` or `Done`
- **THEN** the API returns `400` with a message and changes nothing

#### Scenario: Update

- **WHEN** a task is updated
- **THEN** only the supplied fields change, `eventId` is unchanged, and `updatedAt`
  is refreshed

#### Scenario: Missing task

- **WHEN** an update or delete names a task that does not exist
- **THEN** the API returns `404`

#### Scenario: Sheets failure

- **WHEN** Google Sheets cannot be read or written
- **THEN** the API returns `502` rather than an empty list or a success

#### Scenario: Demo mode

- **WHEN** demo mode is active
- **THEN** no Google or Telegram call is made, tasks are kept in a local scratch
  file under `netlify dev`, and mutations elsewhere return `403`
