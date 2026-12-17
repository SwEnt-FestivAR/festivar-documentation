---
description: "What Firestore and Storage refuse whatever the app sends: who may read and write each collection, what the rules cannot check, and how they are tested."
tags: [guide]
---
The app checks roles before it shows a button, but a modified app could skip that. The
**security rules** are the second check: they run on Firebase's servers, on every read and
write, and refuse what the signed-in user may not do. FestivAR has no server of its own, so
these rules are its only protection on that side.

```flow
The app checks the role -> Sends the write -> The rules check it again -[allowed]-> Saved
The rules check it again -[refused]-> Error in the app :: nothing is written
```

Nobody reads or writes anything without being signed in. A guest counts as signed in.

## Firestore, collection by collection

| Collection | Read | Write |
| --- | --- | --- |
| `events` | any signed-in user | depends on what changes, see below |
| `tasks` | any signed-in user | Team lead and above; Staff may take a task and mark theirs done; anyone may take themselves off |
| `users` | any signed-in user | yourself; others may only remove entries from your events and tasks, or add a task they just created for you |
| `chats` | members of the event | Staff manager and above create, edit and delete; Staff and above write in the chats they belong to |
| `mapContents` | Staff and above | Staff manager and above |

Events and tasks are readable by everyone on purpose: joining by code must find an event
before being a member, and reading an event reads its tasks and members too.

**An event is judged by what the write changes.** Each kind of change has its own rule, and a
write that mixes two kinds is refused:

| Change | Allowed for |
| --- | --- |
| title, dates, place, description, image | Staff manager and above |
| list of tasks, announcements | Team lead and above |
| list of chats | Staff manager and above |
| one role | Staff manager and above, below their own role only |
| a new member | the user themselves, as a visitor |
| a member less | the member themselves, or an admin or the owner for a lower role; never the owner |
| deleting the event | the owner |

The rules also check the shape of what is stored (exactly one owner, at most 100
announcements, a task never over its maximum...), so that a faulty write cannot make a
document unreadable for everyone.

## Storage

| Files | Read | Write |
| --- | --- | --- |
| voice notes of tasks | any signed-in user, while the task exists | Team lead and above in the event of the task; under 20 MiB, audio only |
| voice messages of chats | any signed-in user | any signed-in user; under 20 MiB, audio only |
| images | any signed-in user | any signed-in user; 10 MiB at most, images only |

## What the rules cannot check

Announcements and messages are lists inside one document, and a rule only sees the list
before and after. So these are checked **in the app only**:

- whose announcement is edited: for the rules, a team lead may change anyone's;
- who wrote a message: for the rules, a member who may write in a chat may also delete a
  message of someone else, or sign one with another name.

One rule is looser than what the app does: any signed-in user may delete a profile. The app
never does; the rule is open so that the instrumented tests can clean up after themselves.

## In the code

**The files.** `firestore.rules` and `storage.rules`, at the root of FestivAR. Merging a
change is not enough: the rules must also be deployed to the Firebase project.

**They copy the roles.** `firestore.rules` turns each role into a rank, from 0 for Visitor to
5 for Owner, and each permission into a minimum rank. `storage.rules` lists the roles that may
edit a task. After any change in `Role.kt`, update both.

**Change one thing per write.** A new operation that writes an event must change one group of
fields at a time, and write in an order the rules accept (see [[How data is saved]]). Keep the
order of the lists too: the same tasks in another order count as a change of the tasks.

**Adding a field** to `Event` means adding it to the right group in `firestore.rules`;
otherwise every write that changes it is refused.

**Testing them.** `FirestoreRulesTest` runs the real operations, signed in with each role,
against `firestore.rules`. The other instrumented tests use the permissive
`firestore.test.rules`, because they store data for made-up users: their success says nothing
about the rules. The command is in [[How the app is tested]].

## Read more

- [[Security rules]]: every rule in detail
- [[How roles work]], [[Event roles]]
- [[How data is saved]], [[Cross-repository operations]]
