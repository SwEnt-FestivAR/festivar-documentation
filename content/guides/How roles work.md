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
      Team lead :: adds create, edit and delete tasks; create announcements and edit or delete their own
        Staff :: adds see and take tasks, mark their tasks done, see the members, the chats and the AR view
          Visitor :: everyone who joins starts here; can see the announcements
```

Seeing the event itself is not a permission: every member can.

## The permissions, role by role

| Permission | Visitor | Staff | Team lead | Staff manager | Admin | Owner |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| See announcements | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| See and take tasks, mark own tasks done | | ✓ | ✓ | ✓ | ✓ | ✓ |
| See members, chats and the AR view | | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create, edit, delete tasks | | | ✓ | ✓ | ✓ | ✓ |
| Create announcements, edit or delete own | | | ✓ | ✓ | ✓ | ✓ |
| Edit or delete any announcement | | | | ✓ | ✓ | ✓ |
| Edit the event, manage roles, create chats | | | | ✓ | ✓ | ✓ |
| Kick members | | | | | ✓ | ✓ |
| Delete the event, transfer ownership | | | | | | ✓ |

Some permissions exist twice, with and without **own**: "edit own announcement" only
covers announcements the member wrote, "edit announcement" covers all of them. The same
goes for tasks. Pinning an announcement counts as editing it, and changing the layout of
the site in AR as editing the event.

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
themselves or kick the owner. Tasks are not assigned by someone else: each member takes a
task for themselves. A member moved to a role that cannot see and take tasks (Visitor) is
taken off the tasks they were on.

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
    canAct, canSetRole, canKick :: ask, refusing what the rules forbid
  Screens :: check the role before showing a button and again before saving
```

Roles are checked twice: **in the app**, as above, and **by the database**, whose rules in
`firestore.rules` refuse a write the role does not allow, whatever the app sends. A few
checks exist only in the app, such as who wrote an announcement. See
[[How the security rules work]].

## In the code

**Asking before acting.** Every check is one call on the `Event`, with the user's id:

| To know whether a member may... | Call |
| --- | --- |
| do something their role allows | `event.canAct(uid, Permission.CAN_CREATE_TASK)` |
| edit, delete or mark a task done | `event.canEditTask(uid, task)`, `canDeleteTask`, `canMarkTaskDone` |
| edit or delete an announcement | `event.canEditAnnouncement(uid, a)`, `canDeleteAnnouncement` |
| change a role, or kick | `event.canSetRole(actorId, userId, newRole)`, `canKick(actorId, userId)` |

The task and announcement checks handle "own" permissions for you: a member may edit
their own task with `CAN_EDIT_OWN_TASK`, anyone's with `CAN_EDIT_TASK`. They live in
`model/event/EventPermissionHandler.kt`.

**Changing roles.** Use `dataRepository.changeRole(eventId, actorId, userId, newRole)` and
`dataRepository.kickMember(eventId, actorId, userId)`. They check the rules above again
(`IllegalArgumentException`, nothing written), update the member's profile and tasks, and
work offline too: the change is kept and done again on reconnect (see
[[How offline mode works]]). Underneath, `event.setRole` and `event.transferOwnership`
return a new `Event` and throw when the rules forbid it, so a forgotten check cannot write
a wrong role. `Role.canHoldTasks` says whether a role stays on its tasks.

**What the model does not check.** `Task` and `Announcement` know nothing of roles:
`task.attachVoiceNote` or `announcement.editTitle` work for anyone. Call the check in the
view model before the change, as the screens do, and use the same check to hide the button.

**Adding a permission.** Add it to `Permission`, then to the set of the lowest role that
should have it in `Role.kt`: each role's set includes the sets of the roles below it. Then
change `firestore.rules` to match: it holds its own copy of the ranks of the roles.

## Read more

- [[Event roles]]: every permission, rule and function in detail
- [[Event details]]: the members list, role changes and kicks
- [[How the security rules work]]
- [[How the data fits together]]
