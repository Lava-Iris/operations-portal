## ADDED Requirements

### Requirement: Single-Event View

The interface SHALL provide a read-only view of one event at `/events/:eventId`,
opened from the dashboard, showing the event's name, date, venue, description,
resources and tasks.

#### Scenario: Opening an event

- **WHEN** the operator selects an event card on the dashboard
- **THEN** the URL becomes `/events/<taskId>` and that event's details are shown
- **AND** the browser back button returns to the dashboard

#### Scenario: Missing values

- **WHEN** the event has no valid date or no venue
- **THEN** the field reads "To be confirmed"
- **AND** no `undefined`, `null` or invalid date text is rendered
- **AND** a description that is empty is omitted

#### Scenario: Unknown event

- **WHEN** no loaded event matches the identifier in the URL
- **THEN** a not-found message is shown with links back to the dashboard and events list

#### Scenario: Loading fails

- **WHEN** the task request fails while the event view is open
- **THEN** an error is announced instead of an empty or not-found event, with a retry control
- **AND** the stored password is kept unless the response was `401`

### Requirement: Event Resources

The event view SHALL render a link only for an absolute HTTPS URL, opening in a new
tab with `rel="noopener noreferrer"`, and SHALL NOT construct or guess URLs.

#### Scenario: Drive link unavailable

- **WHEN** the Drive URL is empty, not HTTPS, or malformed
- **THEN** the Drive folder is labelled unavailable and no link is rendered

### Requirement: Event Task Grouping

The event view SHALL group the event's tasks by the `status` values present in the
API response and SHALL NOT introduce statuses of its own.

#### Scenario: Grouping

- **WHEN** the event's tasks carry the statuses `Pending` and `Blocked`
- **THEN** one group per status is shown, each with a heading and a task count
- **AND** each task shows its status as text

#### Scenario: No tasks

- **WHEN** the event has no tasks
- **THEN** an empty-state message is shown

### Requirement: Deep Link Restoration

The interface SHALL return an operator to the route they requested after unlocking.

#### Scenario: Deep link while locked

- **WHEN** an event URL is opened with no valid session
- **THEN** the unlock screen is shown, and after a successful unlock the event opens
