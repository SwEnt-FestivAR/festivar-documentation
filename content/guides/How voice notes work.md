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
```

There is no "voice note" table of its own: the note is saved with its task, by the task's
own repository. The chat model can hold a voice message too, but no chat screen records
or plays one yet.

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
Voice notes in the code
  Task details screen
    VoiceNoteController :: ties the pieces to one task
      VoiceRecorder :: records, gives a temporary file {phone}
      AudioRepository :: uploads and deletes files {Storage}
      VoicePlayer :: plays from a URL {phone}
  model
    VoiceNote :: the description saved in the task
```

## Read more

- [[Voice notes and audio]], [[Recording a voice note]], [[Playing a voice note]], [[Deleting a voice note]]
- [[Task voice note]], [[Voice notes and audio model]]
- [[How tasks work]]
