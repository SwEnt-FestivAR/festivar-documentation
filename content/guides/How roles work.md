---
description: "The six roles of an event, the permissions each one adds, and who can promote, demote or kick whom."
tags: [guide]
---
Every member of an event has exactly **one role in that event**. The role decides what
the member can do there, and nothing else: the same person can own one event and be a
simple visitor in another.

## Six roles, each containing the one below

Roles are stacked: each role has every permission of the roles below it, plus its own.
Read the boxes from the inside out.

```nest
Owner :: one per event, cannot be removed; adds delete the event and transfer ownership
  Admin :: adds kick members
    Staff manager :: adds edit the event, manage roles, create chats, edit or delete any announcement
      Team lead :: adds create, edit, delete and assign tasks; create announcements and edit or delete their own
        Staff :: adds see and take tasks, mark their tasks done, see the members and the chats
          Visitor :: everyone who joins starts here; can see the announcements
```

Seeing the event itself is not a permission: every member can.

## The permissions, role by role

| Permission | Visitor | Staff | Team lead | Staff manager | Admin | Owner |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| See announcements | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| See and take tasks, mark own tasks done | | ✓ | ✓ | ✓ | ✓ | ✓ |
| See members and chats | | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create, edit, delete, assign tasks | | | ✓ | ✓ | ✓ | ✓ |
| Create announcements, edit or delete own | | | ✓ | ✓ | ✓ | ✓ |
| Edit or delete any announcement | | | | ✓ | ✓ | ✓ |
| Edit the event, manage roles, create chats | | | | ✓ | ✓ | ✓ |
| Kick members | | | | | ✓ | ✓ |
| Delete the event, transfer ownership | | | | | | ✓ |

Some permissions exist twice, with and without **own**: "edit own announcement" only
covers announcements the member wrote, "edit announcement" covers all of them. The same
goes for tasks. Pinning an announcement counts as editing it, closing the event as
editing the event.

## Who can change whose role

One rule decides everything: a role **dominates** another when it has all its
permissions and more. Since roles are stacked, each role dominates every role below it.

To change a member's role, you need the "manage roles" permission and you must dominate
both the member's current role and the new one. To kick a member, you need "kick members"
and you must dominate their role.

```flow
Staff manager -[can move members between]-> Visitor · Staff · Team lead
Admin -[can also give or take]-> Staff manager :: and kick anyone below Admin
Owner -[can also give or take]-> Admin :: and kick anyone except themselves
```

Nobody can change their own role, change the owner's role, give the owner role, kick
themselves or kick the owner. Assigning a task to someone follows the same idea: you need
"assign tasks" and must dominate the assignee.

## Owner

The event always has exactly one owner, the member who created it. The owner cannot be
removed. Ownership can be transferred to another member, who becomes owner while the
previous owner becomes admin (the model supports it; no screen offers it yet).

## Where roles are checked

```nest
Roles in the code
  Role :: the six roles, each with its set of permissions
    dominates, canManageTo, canKick :: the rules above
  Event :: stores one role per member, by user id
    canAct, setRole, kickMember :: ask or change, refusing what the rules forbid
  Screens :: check the role before showing a button and again before saving
```

Roles are checked **in the app**. On `main`, the database rules let any signed-in user
read and write every document; only the storage of voice notes looks at the role
(FestivAR issue #949).

## In the code

**Asking before acting.** Every check is one call on the `Event`, with the user's id:

| To know whether a member may... | Call |
| --- | --- |
| do something their role allows | `event.canAct(uid, Permission.CAN_CREATE_TASK)` |
| edit, delete or mark a task done | `event.canEditTask(uid, task)`, `canDeleteTask`, `canMarkTaskDone` |
| give a task to someone | `event.canAssignTask(actorId, assigneeId)` |
| edit or delete an announcement | `event.canEditAnnouncement(uid, a)`, `canDeleteAnnouncement` |
| change a role, or kick | `event.canSetRole(actorId, userId, newRole)`, `canKick(actorId, userId)` |

The task and announcement checks handle "own" permissions for you: a member may edit
their own task with `CAN_EDIT_OWN_TASK`, anyone's with `CAN_EDIT_TASK`. They live in
`model/event/EventPermissionHandler.kt`.

**Changing roles.** `event.setRole(actorId, userId, newRole)`, `kickMember` and
`transferOwnership` return a new `Event` and throw `IllegalArgumentException` when the
rules above forbid it, so a forgotten check cannot write a wrong role. Save the returned
event with `eventsRepository.editEvent(eventId, event)`. To kick, use
`dataRepository.kickMember(eventId, actorId, userId)`, which also updates the kicked
member's profile.

**What the model does not check.** `Task` and `Announcement` know nothing of roles:
`task.attachVoiceNote` or `announcement.editTitle` work for anyone. Call the check in the
view model before the change, as the screens do, and use the same check to hide the button.

**Adding a permission.** Add it to `Permission`, then to the set of the lowest role that
should have it in `Role.kt`: each role's set includes the sets of the roles below it.

## Read more

- [[Event roles]]: every permission, rule and function in detail
- [[Event details]]: the members list, role changes and kicks
- [[How the data fits together]]
