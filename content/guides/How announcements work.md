---
description: "Announcements of an event, their priority and pinning, and who can publish or edit them."
tags: [guide]
---
An **announcement** is a short message published inside an event and shown to every
member of it: the gates open at 6, the stage moves, it is going to rain.

## Where announcements live

```nest
Event {events}
  announcements :: saved inside the event document, at most 100
    Announcement
      title, content
      priority :: info, warning or urgent
      pinned :: pinned ones come first in the feed
      author
      updated at :: creation or last edit
      link :: optional, opened from the details; the form sets one
```

There is no announcement table: changes go through the event, each one in a transaction
that only rewrites the list of announcements, so two people editing at once do not
overwrite each other.

## Who can do what

```flow
Visitor -[read]-> Announcement feed :: every member can
Team lead -[publish, edit or delete their own]-> Announcement
Staff manager -[edit, pin or delete any]-> Announcement :: Admin and Owner too
```

Pinning counts as editing. The feed lists pinned announcements first, then the others by
day, with filters by priority.

## In the code

Announcements are stored inside their event, but written through `EventsRepository`, one
announcement at a time:

| To... | Call |
| --- | --- |
| publish | `eventsRepository.addAnnouncement(eventId, announcement)` |
| edit | `eventsRepository.editAnnouncement(eventId, announcement)` |
| pin or unpin | `eventsRepository.setAnnouncementPinned(eventId, ...)` |
| delete | `eventsRepository.deleteAnnouncement(eventId, announcementId)` |

**Editing.** `Announcement` is immutable: `editTitle(title, at)`, `editContent`,
`editPriority`, `editLinks` each return a new one with `updatedAt = at`. Pass the current
time (`ZonedDateTime.now()`) as `at`; a time before the last edit is refused. `links` is a
list, but the form has one link field and saves a list of zero or one; blank or duplicate
links are refused. A title holds at most 80 characters
(`ANNOUNCEMENT_TITLE_MAX_LENGTH`), a content 500 (`ANNOUNCEMENT_CONTENT_MAX_LENGTH`).

**Before calling.** Check `event.canAct(uid, Permission.CAN_CREATE_ANNOUNCEMENT)` to
publish, `event.canEditAnnouncement(uid, a)` or `canDeleteAnnouncement` for the others. The
database rules only check that the member is a team lead or above: the list is one field, so
they cannot tell whose announcement changed (see [[How the security rules work]]).

**Offline.** Publishing, editing, pinning and deleting need the connection, and their
buttons are greyed out without it (see [[How offline mode works]]).

## Read more

- [[Announcements]], [[Announcement feed]], [[Announcement details]], [[Create announcement]], [[Edit announcement]]
- [[Announcements model]]
- [[How roles work]]
