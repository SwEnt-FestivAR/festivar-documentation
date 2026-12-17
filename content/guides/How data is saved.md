---
description: "The single DataRepository behind every screen, and how changes that touch several objects are written and undone."
tags: [guide]
---
Screens never talk to the database directly. Each one receives the same
**DataRepository**, created once when the app starts, and goes through it.

## One object, one repository per kind of data

```nest
DataRepository :: one for the whole app
  Accounts :: sign in, sign up, sign out {Authentication}
  Events :: with their announcements and roles {events}
  Tasks {tasks}
  Users {users}
  Chats :: with their messages {chats}
  Images :: chat images, profile pictures, event images {Storage}
  Audio files :: voice notes of tasks and voice messages of chats {Storage}
  Site areas and placed objects :: the layout of the site, drawn in AR {mapContents}
  Waiting changes :: the changes made offline, until they are sent
Outside it
  Place search :: looks up addresses by name {Nominatim}
```

There is no dependency injection framework: the repository is passed by hand from the root
of the app, through the navigation graph, into each screen's ViewModel. Tests can pass an
in-memory version instead.

## Changes that touch several objects

The same fact is often written in two places (an event lists its members, a user lists
their events). Operations that change several objects together are written once, in the
DataRepository, and follow the same two phases:

```flow
Read everything needed -> Compute every new version :: a broken rule stops here, before any write
Write the first object -> Write the next one -> … -> Done :: each write records how to undo it
A write fails -> Undo the writes already made, newest first -> Report the error
```

```nest
Operations written this way
  create or delete an event :: the event, its chats, its tasks, its members' profiles
  join an event, leave it, kick a member
  create or delete a task :: the task, its event, the profiles of the people on it
  take a task, give it back, mark it done
  change a member's role
  create or delete a chat
  delete an area of the site :: with every object placed in it
```

The undo is not a database transaction: if someone else changed the same data between
the read and the undo, the undo can overwrite it, and if an undo itself fails the app
reports that the data may be inconsistent.

## Reading

Most data is read with one-shot requests: screens read again when they come back to the
front, and the chat conversation polls every 3 seconds. The layout of the site (areas and
placed objects) is the exception: the AR view listens to it live. What was read is also
kept on the disk, so it can be read again offline (see [[How offline mode works]]).

## In the code

**Getting the repository.** The root of the app creates one `DataRepositoryFirebase()`
and passes it down: `FestivAR` → each NavGraph → each view model. A view model receives a
`DataRepository` in its constructor and never builds one. Each repository is a property of
it: `authRepository`, `eventsRepository`, `tasksRepository`, `usersRepository`,
`chatRepository` (nullable), `imageStorage`, `audioRepository`,
`placedObjectsRepository` and `siteAreasRepository` (both nullable), `pendingChanges`.

**Choosing the call.** Use the `DataRepository` operation when the change touches several
objects (`createEvent`, `deleteEvent`, `joinEvent`, `quitEvent`, `kickMember`, `changeRole`,
`addTask`, `deleteTask`, `joinTask`, `quitTask`, `markTaskDone`, `createChat`,
`deleteChat`, `deleteMessage`, `addArea`, `renameArea`, `deleteArea`). Use the repository
directly to read, or to change one object alone (`eventsRepository.editEvent`).

**Writing a new operation** that touches several objects: add it to `DataRepository` in the
same two phases. First read and build every new version (the model's rules throw here),
then write them one by one, pushing an undo for each write onto `undoProcess`; on failure,
run the undos and rethrow. The existing operations are the template. Decide too what it
does offline: keep it for later, or refuse it (see [[How offline mode works]]).

**The order of the writes matters**, because the database rules judge each write on what is
stored at that moment. Deleting an event removes its tasks, chats, objects and areas first
and the event last: without the event, the rules could no longer read the role of the member.
A new task is stored before the event lists it, for the same reason. Run `FirestoreRulesTest`
on a new operation (see [[How the security rules work]]).

**Ids.** New objects get their id from their repository first: `getNewUid()`.

**Errors.** Calls are `suspend` and throw on failure. A
`DataInconsistencyException` means an undo failed too: the data may be half written. A
`NotCachedException` means the app is offline and the data was never loaded.

**Tests.** `DataRepositoryLocal` and the `*RepositoryLocal` classes keep everything in
memory: pass them instead of the Firebase ones.

## Read more

- [[Data repository]], [[Cross-repository operations]], [[Offline changes]]
- [[How the data fits together]]
