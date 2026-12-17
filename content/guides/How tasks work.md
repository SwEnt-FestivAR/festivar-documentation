---
description: "What a task is, who can create and take one, and the life of a task from open to done."
tags: [guide]
---
A **task** is something to do during an event: set up the stage, run the bar from 9 to
11, welcome the artists. It belongs to exactly one event and is done by the members who
**take** it.

## What a task holds

```nest
Event
  Task {tasks} :: saved as its own document; the event keeps its id
    title, description
    start, end, estimated time :: all optional; the end is never before the start
    location :: an optional place with a name and coordinates, shown on a map
    priority :: none, low, medium, high or urgent
    places :: how many people it needs (at least 1)
    assignees :: the members who took it, never more than the places
      taken at :: when each one took it
    done :: a single flag for the whole task
    voice note :: optional, see the voice notes guide
    creator :: never changes
```

## The life of a task

```flow
Created -> Open -[a member takes it]-> Taken -[mark done]-> Done
Taken -[give it back]-> Open :: the place is free again
Open -[all places taken]-> Full :: others can no longer take it
```

Each person sees the task from their side: **Open** (a place is left), **Taken** (full,
and not by them), **Yours** (they are on it) or **Done**.

- **Take**: any member from Staff up can take an open task. The task, the event and the
  member's own list of tasks are updated together.
- **Give it back**: the member leaves the task, after a confirmation.
- **Mark done**: only someone on the task can do it, and only with the "mark done"
  permission.
- Before taking or marking done, the app reads the task and the member's role again, so a
  role changed in the meantime is respected.

## Who can do what

```flow
Staff -[see and take]-> Task
Team lead -[create, edit, delete, pin on the map]-> Task :: and record its voice note
```

Visitors do not see tasks at all, and a member moved down to Visitor is taken off their
tasks. The exact rules are in [[How roles work]].

## Two lists of tasks

```nest
Task lists
  Event tasks :: every task of one event, filtered and grouped by day and part of the day
  My tasks :: every task the user took, across all their events, in the bottom bar
```

## In the code

**The object.** `Task` is immutable. Its changes return a new task and throw when a rule
is broken: `addAssignee(user)` (full task, or already on it), `removeAssignee(uid)`,
`complete()`, `attachVoiceNote`, `removeVoiceNote`. To edit fields, use `copy(...)`.

**Which call to use.** A task is written in several places (the task, its event, the
profiles of the people on it), so most changes go through `DataRepository`, which keeps them
together and undoes them if a write fails:

| To... | Call |
| --- | --- |
| create a task | `dataRepository.addTask(task)`, with `taskId = tasksRepository.getNewUid()` |
| delete it | `dataRepository.deleteTask(taskId)` |
| take it, give it back | `dataRepository.joinTask(taskId, uid)`, `quitTask(taskId, uid)` |
| mark it done | `dataRepository.markTaskDone(taskId, uid)` |
| change its fields | `tasksRepository.editTask(taskId, newTask)` |
| read | `tasksRepository.getTask(taskId)`, `getAllTasks(eventId)` |

**Before calling.** Check the role with `event.canEditTask`, `canDeleteTask`,
`canMarkTaskDone` or `canAct(uid, Permission.CAN_TAKE_TASK)` (see [[How roles work]]): the
repositories do not.

**Offline.** Creating, taking, giving back and marking done are kept on the phone and done
again on the latest data on reconnect; a take of a task that became full is refused then.
An edit never writes the people on the task, so it does not undo someone's take. See
[[How offline mode works]].

## Read more

- [[Tasks]], [[Tasks overview]], [[Task details]], [[My tasks]], [[Create task]], [[Edit task]]
- [[Tasks model]], [[Offline task actions]]
- [[How voice notes work]], [[How data is saved]]
