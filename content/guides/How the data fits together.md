---
description: "The objects of FestivAR (users, events, tasks, announcements, chats, voice notes) and what contains what."
tags: [guide]
---
FestivAR is built around one object: the **event**. A festival, a concert or any organised
meeting is an event, and almost everything else in the app lives inside one: the people
who joined it and their roles, the tasks to do, the announcements, the chats.

## What contains what

The boxes below show ownership: an object drawn inside another belongs to it. A tag says
where the object is saved.

```nest
User {users} :: a person with an account
  joined events :: ids of the events they are a member of
  assigned tasks :: ids of the tasks they took or created
  profile picture :: an image in storage
Event {events} :: the centre of the app
  members :: the users who joined, the owner first
  roles :: one role per member, from Visitor to Owner
  announcements :: saved inside the event itself, at most 100
  tasks :: only their ids; each task is its own document
  chat ids :: only the ids; the first one is the general chat
  join code :: six characters taken from its id, to join it
  image, dates, location :: what the event is, when and where
Task {tasks} :: something to do during one event
  assignees :: the members who took it, up to its maximum
  voice note :: at most one, its audio file in storage
  priority, times, place :: optional details
Chat {chats} :: a conversation of one event
  members :: empty for the general chat, which means everyone
  messages :: saved inside the chat, oldest first
    text :: with an optional image
    voice :: a voice message, its audio file in storage
Site layout {mapContents} :: one per event, drawn in AR
  areas :: parts of the site, such as a hall
  placed objects :: a stage, a tent... with a size and a direction
```

## Links between the objects

Most links are stored as ids, in both directions, so each side can be read on its own.

```flow
User -[joined events]-> Event -[members]-> User :: joining an event writes both sides
User -[assigned tasks]-> Task -[assignees]-> User :: taking a task writes both sides
Event -[tasks]-> Task -[eventId]-> Event :: a task always belongs to exactly one event
Event -[chat ids]-> Chat -[eventId]-> Event :: the general chat has the same id as its event
```

Because the same fact is written in two or three places, changes that touch several
objects (creating an event, taking a task, kicking a member) all go through one place
that writes every side and undoes its writes if one fails: see [[How data is saved]].

## Where it is saved

```nest
Firebase
  Firestore {database} :: one collection per object
    users
    events :: with their announcements and roles inside
    tasks :: with their voice note description inside
    chats :: with their messages inside
    mapContents :: per event, its areas and its placed objects
  Storage {files}
    image/chat, image/pfp, image/events :: chat images, profile pictures, event images
    audio/voice-note :: one folder per task
    audio/chat :: one folder per chat
  Authentication {accounts} :: email and password, Google, or anonymous
```

Every object is **immutable** in the code: a change builds a new copy that checks its own
rules again (an event always has exactly one owner, a task never has more assignees than
its maximum, and so on). Breaking a rule throws before anything is saved. The database checks
the main rules once more on its side: see [[How the security rules work]].

## In the code

Each object of the diagram is a Kotlin data class in `model/`, immutable: `Event`,
`Task`, `User`, `Chat`, `Announcement`, `VoiceNote`, `PlacedObject`, `SiteArea`. A change is a call that returns a new
version (`event.addMember(user)`, `task.complete()`), which checks its rules and throws if
one is broken; the new version is then saved. The "contains" of the diagram is a field
holding the objects (`event.tasks`, `event.announcements`) and a "points to" is a field
holding ids (`event.chatIds`, the joined events of a user). How each one is saved is in
[[How data is saved]].

## Read more

- [[Events model]], [[Tasks model]], [[Chat model]], [[Announcements model]], [[Users model]]
- [[Voice notes and audio model]], [[Map and AR model]], [[Data repository]]
