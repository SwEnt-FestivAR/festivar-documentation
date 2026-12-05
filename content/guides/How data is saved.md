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
Outside it
  Voice note audio :: given to the task details screen only {Storage}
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
  join an event, kick a member
  create or delete a task :: the task, its event, the profiles of the people on it
  take a task, give it back
  create a chat
```

The undo is not a database transaction: if someone else changed the same data between
the read and the undo, the undo can overwrite it, and if an undo itself fails the app
reports that the data may be inconsistent.

## Reading

Everything is read with one-shot requests; nothing listens for live updates. Screens read
again when they come back to the front, and the chat conversation polls every 3 seconds.

## Read more

- [[Data repository]], [[Cross-repository operations]]
- [[How the data fits together]]
