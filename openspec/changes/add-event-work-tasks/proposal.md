## Why

Organisers can record an event but cannot create the volunteer work tasks that
belong to it. The legacy task-named API and `Tasks` sheet describe events, so they
cannot be reused as work tasks without mixing two concepts and losing a reliable
event association.

## What Changes

- Add `/api/work-tasks`, an authenticated endpoint to list, create, update and
  delete work tasks for an event.
- Persist work tasks on a separate `WorkTasks` sheet tab, each row carrying the
  stable ID of its event. Event rows on `Tasks` are unchanged.
- Add create, edit, status change and delete (with confirmation) to the event view.
- Support demo mode with a local scratch store and no Google, Drive or Telegram call.

Event creation, Drive provisioning and Telegram notification are unchanged.
