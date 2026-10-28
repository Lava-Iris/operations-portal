## ADDED Requirements

### Requirement: Event Work Tasks

The event view SHALL list the work tasks associated with the event's ID, grouped by
status in the order `To do`, `In progress`, `Done`, followed by any other stored
value, and SHALL NOT show tasks of other events.

#### Scenario: Grouping

- **WHEN** the event's tasks have the statuses `Done` and `To do`
- **THEN** a `To do` group is shown before a `Done` group, each with a count

#### Scenario: Missing optional details

- **WHEN** a task has no description, assignee or due date
- **THEN** it reads "Unassigned" and "No due date", and no `undefined`, `null` or
  invalid date text is rendered

#### Scenario: No tasks

- **WHEN** the event has no tasks
- **THEN** an empty state with a create-task action is shown

#### Scenario: Tasks fail to load

- **WHEN** the task request fails
- **THEN** an error with a retry control is shown instead of an empty state

### Requirement: Work Task Management

The event view SHALL let an operator create a task, edit its title, description,
assignee and due date, change its status among the supported statuses, and delete
it after an explicit confirmation.

#### Scenario: Create

- **WHEN** the operator submits a task with a title
- **THEN** the task is saved for that event and appears after the list reloads

#### Scenario: Rejected input

- **WHEN** the API rejects a submission
- **THEN** its message is shown and the form stays open with the entered values

#### Scenario: Delete confirmation

- **WHEN** the operator selects Delete
- **THEN** nothing is removed until they confirm, and Keep task cancels

#### Scenario: Expired session

- **WHEN** any work-task request returns `401`
- **THEN** the password is cleared and the unlock screen is shown

#### Scenario: Temporary failure

- **WHEN** a request fails for another reason
- **THEN** an error is shown and the stored password is kept
