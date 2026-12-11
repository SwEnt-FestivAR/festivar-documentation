---
description: "What a voice note is, where it lives (in a task, its audio in storage), and how it is recorded, played and deleted."
tags: [guide]
---
A **voice note** is a short spoken recording attached to a task, so the person who takes
the task can hear what to do instead of reading it. A task has at most one.

## Where a voice note lives

A voice note is split in two: a small description saved inside the task, and the audio
file itself, saved in file storage. The description points to the file by its URL.

```nest
Event
  Task {tasks} :: a task document in the database
    Voice note :: at most one per task, saved inside the task
      id
      audio URL :: where the file can be played from
      duration :: always positive
      recorded at
      waveform :: 40 bars between 0 and 1, the shape shown on screen
Storage {files}
  audio/voice-note
    one folder per task
      the audio file (.m4a) :: AAC, 44.1 kHz, smaller than 20 MiB
  audio/chat
    one folder per chat :: the voice messages
```

There is no "voice note" table of its own: the note is saved with its task, by the task's
own repository. A chat sends voice messages with the same pieces: a `VoiceNote` inside a
message, its file under `audio/chat` (see [[How chats work]]).

## Recording and sending

```flow
Allow the microphone -> Hold the button -[release]-> Recording ready :: at least 1 second; nothing is uploaded yet
Recording ready -[confirm]-> Upload the file -> Save the note in the task -> Delete the local file
Recording ready -[cancel]-> Delete the local file
```

The recording is first kept as a temporary file on the phone. Only after the user
confirms is it uploaded, described as a voice note, attached to the task and saved. If
the upload or the save fails, a file already uploaded is deleted again so no orphan file
stays in storage; the recording is kept and the user can retry.

Only members who may **edit the task** can record or delete its note: team leads and every
role above them (see [[How roles work]]). Everyone who can see the task can play it. To
replace a note, delete it first: a task never holds two.

## Playing

The audio is streamed from its URL; nothing is downloaded to the phone.

```flow
Idle -[play]-> Playing -[pause]-> Paused -[resume]-> Playing
Playing -[end of the note]-> Idle
Playing -[cannot load within 10 s]-> Failed :: the user can try again
```

One note plays at a time: starting another one stops the first.

## Deleting

```flow
Trash button -> Confirm -> Remove the note from the task and save -> Delete the audio file
```

The task is saved first. If deleting the file then fails, the task is already clean and
only an unused file is left in storage.

## The pieces in the code

```nest
Task details screen
  TaskDetailsViewModel :: gets the services when the screen is opened
    VoiceNoteController :: the voice note section of one task
      VoiceNoteRecording :: record, send, retry
      VoiceNotePlayback :: play, pause, seek
      VoiceNoteDeletion :: delete
    VoiceNoteServices :: all three or none
      VoiceRecorder :: records, gives a temporary file {phone}
      AudioRepository :: uploads and deletes files {Storage}
      VoicePlayer :: plays from a URL {phone}
model
  Task :: attachVoiceNote, removeVoiceNote
  VoiceNote :: the description saved in the task
```

## The contracts: what to know before changing anything

The recorder, the storage and the player never call each other. Each one only implements
an interface, and all these interfaces sit in one file, `model/audio/AudioContracts.kt`. It
is the place to read first: its header lists, step by step, how the pieces must be used.
Most of the voice note code is the task details view model following that list.

**The three interfaces.**

| Interface | What it does | Its state |
| --- | --- | --- |
| `VoiceRecorder` | `start`, `pause`, `resume`, `stop` (gives an `Audio`), `cancel` | `RecorderState`: Idle, Recording (elapsed time, paused or not), Failed |
| `AudioRepository` | `upload(audio, taskId, subFolder)` gives the URL, `delete(url)` | none: both are `suspend` and throw `IOException` |
| `VoicePlayer` | `play(url)`, `pause`, `resume`, `stop`, `seekTo`, `release` | `PlayerState`: Idle, Playing, Paused, Failed, plus a `position` |

The screen only shows these states; it never asks the recorder or the player directly.

**Who owns the temporary file.** `VoiceRecorder.stop()` returns an `Audio`: a file on the
phone, its duration and its waveform. From that moment the caller owns the file and must
delete it, whether the upload worked or not. If recording fails, the recorder deletes the
file itself.

**The order of the steps.** Adding a note is always: check the microphone permission,
record, `stop`, `upload`, delete the local file, build a `VoiceNote` with the URL, call
`task.attachVoiceNote(note)`, then save the returned task. Removing is the reverse order:
`task.removeVoiceNote()`, save the task, and only then `AudioRepository.delete(url)`. The
task is always saved before the file is deleted, so a failure can leave an unused file in
storage, never a task pointing to a missing file.

**What the model refuses.** A `Task` is immutable: `attachVoiceNote` returns a new task,
and throws if the task already has a note. A `VoiceNote` refuses a blank id or URL, a
duration that is not positive, and waveform bars outside 0–1. The model does **not** check
permissions: the caller must check that the user may edit the task.

**All the services or none.** The task details and chat view models get a
`VoiceNoteServices` (recorder, storage, player) from the root of the app, through
`taskGraph` and `chatGraph`. Without one (their default) nothing can be recorded, deleted
or played. To test voice notes, pass fakes of the three interfaces. `upload` puts the file
under `audio/<subFolder>/<id>/`: `voice-note` (the default) for a task, `chat` for a chat.
`AudioRepositoryProvider.repository` gives the shared storage to code outside a screen,
such as `DataRepository`, which deletes the files of deleted tasks and chats.

**Release the player.** `VoicePlayer.release()` must be called when the screen is closed;
the player cannot be used after that. The view model does it in `onCleared`, through the
controller.

## Read more

- [[Voice notes and audio]], [[Recording a voice note]], [[Playing a voice note]], [[Deleting a voice note]]
- [[Task voice note]], [[Voice notes and audio model]]
- [[How tasks work]]
