---
description: "What still works without a connection, how changes made offline wait on the phone and are sent on reconnect, and what to do when writing a new change."
tags: [guide]
---
The app keeps working when the phone loses the network. What was already loaded can be
read, most changes are kept on the phone, and they are sent in order as soon as the
connection comes back. The actions that cannot wait are greyed out, some with the reason
under them.

## What works offline

```nest
Offline
  Reading :: anything loaded before, also after a restart {Firestore cache}
    never loaded :: a clear message instead of an endless loading
  Kept and sent later
    create an event, edit it
    create a task, edit it, take it, give it back, mark it done
    change a member's role, kick a member
    send a chat message, edit a chat
    edit the profile :: not its picture, which is a file upload
  Greyed out :: they need the server at once
    delete anything, leave an event :: so that everyone knows at once
    join an event with a code, sign in, sign up, reset the password
    publish, edit or pin an announcement
    create a chat
    open the AR view
    anything that sends a file :: an image, a voice note
```

A file upload is never kept for later. If the connection drops while a file is being sent,
the upload fails after 30 seconds instead of the default 10 minutes, so its screen can show
the error quickly.

## From the phone to the server

```flow
A change offline -> Checked on the data the phone has :: a broken rule stops here -> Kept on the phone :: in order, in a file that survives a restart
Kept on the phone -> Shown at once :: the screens read the waiting changes too
Connection back -> Each change sent, oldest first -[still possible]-> Written
Each change sent, oldest first -[no longer possible]-> Refused :: kept aside with its reason
Each change sent, oldest first -[server out of reach]-> Stop :: all sent again at the next reconnect
```

The changes are sent when the connection comes back, when the app starts online, and
when a change is kept while online. Sending stops at the first change that cannot reach
the server, so that a later change never overtakes an earlier one.

## The two kinds of change

Each change is sent with the rule of its kind, so that it never erases someone else's work:

| Kind | Example | Sent on reconnect |
| --- | --- | --- |
| **Edit** | new fields of a task | only if nobody changed the document since the phone read it; else refused |
| **Action** | create a task or an event, take a task, kick a member, send a message | done again on the latest data of the server, only if still possible (the task may be full by then); counted as done if the server already has it |

An edit never writes the fields that only actions change (the people on a task, for
example). So an edit is not refused because someone took the task in the meantime.

## How it is built

```nest
Offline mode {model/offline}
  ConnectivityRepository :: is the app online? one answer for every screen {model/connectivity}
  PendingChangesStore :: the waiting changes, kept in a file on the phone
    PendingChange :: one change: collection, document, kind, data, document as it was read
  PendingChangesSync :: sends the waiting changes when online, started once by MainActivity
    PendingChangeReplayer :: the rule of one collection
      EditReplayer :: edits of tasks, events, users, chats
      EventCreationReplayer, TaskActionReplayer, MemberActionReplayer, ChatMessageReplayer
  FirestoreCache :: keeps what was read on the disk, up to 250 MB {Firestore}
  StorageRetries :: makes a failed upload fail after 30 s {Storage}
```

## In the code

**Is the app online?** In a composable, read `LocalIsOnline.current`. Elsewhere, use
`ConnectivityRepositoryProvider.repository.isOnline` (a `StateFlow<Boolean>`), or
`dataRepository.isOnline()`. Tests and previews use `ConnectivityRepositoryLocal`, set by
hand.

**Greying out an action.** Wrap the button in `OnlineOnly(reason = ...)`. It passes
`enabled` to its content, which must give it to the button, and shows the reason under
it while offline. The reasons are the `OfflineReason` values: `DELETE`, `LEAVE` and
`NEEDS_SERVER`. An `OfflineBanner()` ("You are offline") is ready in the same file, but no
screen shows it yet.

**Reading.** The repositories read with `getOrThrowIfNotCached()` on a query or a
document: offline it reads the cache at once, without the 10 seconds Firestore waits
otherwise. When nothing was ever loaded it throws `NotCachedException`: catch it in the
view model and show a message, not a spinner.

**Writing.** Go through `DataRepository` and the repositories as usual: they keep the change
when the app is offline, or when an earlier change of the same task or event still waits.
The screens show the waiting changes because the repositories read them back
(`waitingTaskActions()`, `waitingMessages(chatId)`, `waitingMemberActions()`).

**Adding a change that works offline.** Pick its kind first. An edit only needs the
fields that actions change to be listed (such as `TASK_ACTION_FIELDS`), so the edit
leaves them alone. A new action needs a class that turns into a `PendingChange` and back
(like `TaskAction`), the code that keeps it in the repository, and a replayer that does it
again on the latest data, added to `PendingChangesSyncProvider`. If the action cannot wait,
wrap its button in `OnlineOnly` instead.

**Refused changes.** `PendingChangesSyncProvider.sync?.refused` lists what was refused,
with the reason. No screen shows it yet.

## Read more

- [[Offline changes]], [[Offline task actions]], [[Offline event changes]], [[Offline components]]
- [[How data is saved]]
- [[How the data fits together]]
- [[How tasks work]], [[How chats work]], [[How roles work]]
