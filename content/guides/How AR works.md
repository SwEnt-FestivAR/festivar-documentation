---
description: "The AR view of an event: the checks before the camera opens, finding the ground, placing an anchor, and the code that turns plan positions into AR."
tags: [guide]
---
The **AR view** of an event opens the camera, finds the ground and lets the user place one
anchor (a small ball) by tapping it. It is reached from the "AR view" row of the event
details, by any member. Today it does not draw the event's layout: the anchor exists only
while the camera is open, and nothing is saved.

## Before the camera opens

Three things must hold before AR can start. Each one that fails has its own screen with
the action that fixes it.

```flow
AR view row -> Can this phone run AR? -[yes]-> Are the AR services installed? -[yes]-> Camera allowed? -[yes]-> AR camera
Can this phone run AR? -[no]-> "AR is not available on this phone"
Can this phone run AR? -[could not tell]-> "Could not check" :: Try again
Are the AR services installed? -[no or too old]-> Install or update :: opens the Play Store, then checks again
Camera allowed? -[no]-> Allow camera :: or Open settings, if it was refused for good
```

The first two questions are one call to ARCore, asked again every 200 ms while it says
"still checking", ten times at most. AR that cannot run wins over the camera question.

## In the camera

```flow
Scanning :: move the phone slowly -[a horizontal plane is tracked]-> Ground found -[tap the ground]-> Anchor placed
Anchor placed -[tap elsewhere]-> Anchor placed :: the ball moves
Any step -[the session fails]-> "AR is not working" -[Try again]-> Scanning :: the checks run again first
```

A tap counts only if it hits a tracked, upward-facing plane. The camera is the only sensor
the code uses; ARCore uses the phone's motion sensors by itself.

## How it is built

```nest
Ar route {Ar/eventId?title=...}
  ArEntryRoute :: the checks above
    ArEntryViewModel :: picks the screen from the answers
      ArSupport :: one question: can this phone show AR? {ARCore}
  ArScreen :: once every check passed
    ArViewModel :: scanning, ground found, anchor placed, failed
    ArCamera :: the only file that talks to ARCore {SceneView}
```

## In the code

**Asking whether AR is possible.** `ArSupport` is a one-function interface:
`suspend fun check(): ArAvailability`, which answers `SUPPORTED`, `NEEDS_INSTALL`,
`UNSUPPORTED` or `UNKNOWN`. `ArCoreSupport(context)` is the real one. To test a screen
without a phone that runs AR, pass a lambda instead:
`ArEntryViewModel(ArSupport { ArAvailability.UNSUPPORTED })`.

**Keeping ARCore in one place.** `ArCamera.kt` is the only file that imports ARCore or
SceneView. It reports what happens through callbacks (`onPlaneFound`, `onAnchorPlaced`,
`onSessionFailed`, ...) to `ArViewModel`, which holds no ARCore type and can be unit
tested. Code that needs a new AR event should follow the same split: read it in
`ArCamera`, decide in the view model. `ArCamera.kt` is left out of test coverage, since it
cannot run without a real AR session.

**From the plan to AR.** `model/ar/ArPlacement.kt` is ready for showing a site in AR,
although no screen uses it yet. A plan position is in metres east (`x`) and north (`y`) of
the site's origin; in AR everything hangs from the anchor, with `x` to its right and `z`
behind it.

- `toArPlacement(position, rotationDegrees, anchorPosition, anchorHeadingDegrees)` gives
  where a thing of the plan sits around the anchor (`ArPlacement(x, z, yawDegrees)`).
- `toPlanPosition(x, z, anchorPosition, anchorHeadingDegrees)` is the exact inverse: it
  turns a tap on the ground into a plan position that can be stored.

Both are plain Kotlin, with no ARCore type, so they run in unit tests.

## Read more

- [[AR entry checks]], [[AR view]]
- [[Map and AR model]], [[Map geometry]]
- [[How maps work]]
