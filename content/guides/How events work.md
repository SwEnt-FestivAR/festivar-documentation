---
description: "The life of an event: creating it, joining with a six-character code, leaving, kicking and deleting, and what each one changes."
tags: [guide]
---
An **event** is what everything else in FestivAR hangs from: its members, their roles, its
tasks, announcements and chats. This guide follows one from its creation to its deletion.

## The life of an event

```flow
Create form -> Event created :: the creator is its owner and only member; its general chat is created with it
Event created -[share the code]-> Others join :: each one as a visitor
Others join -[a staff manager or above changes their role]-> The team is ready
Event -[its end date passes]-> Past :: still there, listed under "Past"
Event -[the owner deletes it]-> Gone :: with its tasks, chats and site layout
```

A guest account can join events but not create one. The overview sorts the events of the
user in three lists, worked out from the dates each time: **Ongoing**, **Upcoming**, **Past**.

## Joining with a code

```flow
Event details -[share button]-> Code sent :: "Join this event on FestivAR with the code ..."
Join -> Type the six characters -> Event found -[Join]-> Member, as a visitor
```

The code is the first six letters or digits of the event's id, in capitals. It is not a
secret invented for the event, so two events can share one: the screen then lists both and
the user picks theirs. Joining needs the connection, since the event is looked up on the
server.

## Leaving, kicking, deleting

| Action | Who | What changes |
| --- | --- | --- |
| **Leave** | every member but the owner | they leave the members, their tasks and the chats of the event |
| **Kick** | an admin or the owner, for a lower role | the same, done by someone else |
| **Delete** | the owner | the tasks, chats, areas and objects go, then the event, and it leaves every member's list |

Someone who left or was kicked can join again with the code, and starts again as a visitor.
When a member opens an event they were kicked from, or one that was deleted, the app goes
back to the overview and says why.

Leaving and deleting need the connection; a kick or a role change made offline waits and is
sent later (see [[How offline mode works]]).

## Who sees what on the details

```nest
Event details
  everyone :: image, title, dates, place, description, join code, announcements, map
  Staff and above :: open tasks, task pins, members, chats, AR view
  Staff manager and above :: Edit event, change roles
  Admin and above :: kick
  Owner :: Delete event, instead of Leave event
```

## In the code

| To... | Call |
| --- | --- |
| create | `dataRepository.createEvent(event)`, with `eventId = eventsRepository.getNewUid()` |
| edit its details | `eventsRepository.editEvent(eventId, newEvent)` |
| find by code | `eventsRepository.getEventsByJoinCode(code)`, which can return several |
| join, leave | `dataRepository.joinEvent(eventId, uid)`, `quitEvent(eventId, uid)` |
| kick, change a role | `dataRepository.kickMember(eventId, actorId, uid)`, `changeRole(...)` |
| delete | `dataRepository.deleteEvent(eventId)` |
| list those of a user | `eventsRepository.getEventsForUser(uid)` |

**The rules of an event.** `Event` is immutable and checks itself when built: a title, an end
after its start, exactly one owner, one role per member, no duplicate member, task or chat,
at most 100 announcements. Breaking one throws `IllegalArgumentException`.

**Past or not.** Use `event.isPast(at)` rather than comparing dates: it also counts a
`closed` event as past. No screen closes an event yet.

**The code.** `joinCodeOf(event)` gives it. It is also stored in the event's document, so
that joining is one query: changing how it is computed would break the codes already stored.

**Reading costs.** Reading one event from Firestore also reads each of its members and each of
its tasks. Read it once and pass it on, rather than again for each check.

## Read more

- [[Events]], [[Events overview]], [[Create event]], [[Join event]], [[Event details]], [[Edit event]]
- [[Events model]], [[Offline event changes]]
- [[How roles work]], [[How data is saved]]
