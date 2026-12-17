---
description: "The AR view of an event: the checks before the camera opens, placing the anchor, aligning the layout with the compass, adding objects and areas, and the code behind it."
tags: [guide]
---
The **AR view** of an event shows its **layout** through the camera: the objects placed on
the site (a stage, a tent, a bar...) are drawn where they stand. The user tells the app
where they stand, taps the ground at their feet, and the layout is drawn around that point,
turned with the compass. A member who may edit the event can also add and delete objects,
and split the site into areas. Everything is saved, and other phones see the changes live.

It is reached from the "AR view" row of the event details, by members whose role can see
the AR view (Staff and above, see [[How roles work]]).

## Before the camera opens

The role is checked first, then three things must hold. Each one that fails has its own
screen with the action that fixes it.

```flow
AR view row -> Can this phone run AR? -[yes]-> Are the AR services installed? -[yes]-> Camera allowed? -[yes]-> AR camera
Can this phone run AR? -[no]-> "AR is not available on this phone"
Can this phone run AR? -[could not tell]-> "Could not check" :: Try again
Are the AR services installed? -[no or too old]-> Install or update :: opens the Play Store, then checks again
Camera allowed? -[no]-> Allow camera :: or Open settings, if it was refused for good
```

The first two questions are one call to ARCore, asked again every 200 ms while it says
"still checking", ten times at most.

## Placing the anchor

```flow
Scanning :: move the phone slowly -[ground found]-> Choose where you stand :: the event location or an object
Choose where you stand -> Tap the ground at your feet -> Anchor placed :: the layout is drawn around it
Anchor placed -[turn left or right]-> Anchor placed :: fixes the direction by hand
Anchor placed -[Realign]-> Tap the ground at your feet
Any step -[the session fails]-> "AR is not working" -[Try again]-> Scanning :: the checks run again first
```

The **anchor** is the point the layout hangs from. Standing "at the event location" means
standing where the event is pinned on the map, the origin of the site's plan. Standing at
an object means standing at its middle, which lets the user anchor the layout from a stage
they can see. The anchor lives only while the camera is open; the objects are what is saved.

**Which way is north.** ARCore knows where the ground is, but not which way north is.
When the anchor is placed, the app reads the compass, corrects it with the magnetic
declination of the event's place, and turns the layout to match. If the compass cannot be
read, or is off, the user turns the layout by hand with the arrows.

## Editing the layout

```flow
Add -> Pick a kind and a name -> Tap the ground where it goes -> Saved :: with the default size of its kind
Tap an object -> Its card :: name, size -[Delete]-> Removed for everyone
Area picker -> Main area · Hall · Courtyard ... :: each area has its own anchor
Area picker -[New area, Rename, Delete]-> Areas changed :: deleting an area deletes its objects
```

Chips at the top filter the objects by kind. Only members who may edit the event see Add,
Delete and the area actions; the others only look.

## How it is built

```nest
Ar route {Ar/eventId?title=...}
  ArEntryRoute :: the role and the checks above
    ArEntryViewModel :: picks the screen from the answers
      ArSupport :: can this phone show AR? {ARCore}
  ArScreen :: once every check passed
    ArViewModel :: anchor, objects, areas, filter, selection, what the user may do
      PlacedObjectsRepository, SiteAreasRepository :: live, through dataRepository {mapContents}
      HeadingSource :: the compass {phone}
    ArCamera :: the only file that talks to ARCore {SceneView}
    ArLayoutOverlay, ArAreaPicker, ArObjectLabel :: the controls over the camera
model/ar
  ArPlacement :: plan position ↔ position around the anchor
  AnchorHeading, Heading, Declination :: which way the anchor faces
  DefaultSizes :: the size a new object gets
```

## In the code

**Asking whether AR is possible.** `ArSupport` is a one-function interface:
`suspend fun check(): ArAvailability`, which answers `SUPPORTED`, `NEEDS_INSTALL`,
`UNSUPPORTED` or `UNKNOWN`. Use `ArSupportProvider.of(context)`; an end-to-end test sets
`ArSupportProvider.override` to a fake answer, since an emulator has no ARCore. To test a
screen alone, pass a lambda: `ArSupport { ArAvailability.UNSUPPORTED }`.

**Keeping ARCore in one place.** `ArCamera.kt` is the only file that imports ARCore or
SceneView. It reports what happens through callbacks to `ArViewModel`: `onPlaneFound`,
`onAnchorPlaced(headingDegrees)`, `onGroundTapped(x, z)`, `onObjectTapped(objectId)`,
`onTrackingChanged`, `onSessionFailed`... The view model holds no ARCore type and is unit
tested. A new AR feature follows the same split: read it in `ArCamera`, decide in the view
model. `ArCamera.kt` is left out of test coverage, since it needs a real AR session.

**From the plan to AR and back.** A plan position is in metres east (`x`) and north (`y`)
of the site's origin; in AR everything hangs from the anchor, with `x` to its right and
`z` behind it. Both functions are plain Kotlin:

- `toArPlacement(position, rotationDegrees, anchorPosition, anchorHeadingDegrees)` gives
  where an object sits around the anchor (`ArPlacement(x, z, yawDegrees)`); the view model
  uses it to draw every object.
- `toPlanPosition(x, z, anchorPosition, anchorHeadingDegrees)` is the inverse: it turns a
  tap on the ground into the plan position of a new object.

**The compass.** `HeadingSource` gives `headings` (degrees from magnetic north, smoothed)
and `reliable` as flows; `CompassHeadingSource(context)` reads the phone's rotation sensor,
which needs no permission. `magneticDeclinationDegrees(position)` turns it into a heading
from true north, the north of the plan. `anchorHeadingDegrees(...)` gives the direction the
anchor faces from the camera's direction. Tests pass a fake `HeadingSource`.

**Writing objects and areas.** The view model checks `canEditLayout` (the role holds
`CAN_EDIT_EVENT`) before each write. Objects go through
`dataRepository.placedObjectsRepository`; areas through `dataRepository.addArea`,
`renameArea` and `deleteArea` (see [[How maps work]] for the stored shape).

## Read more

- [[AR entry checks]], [[AR view]], [[AR placement and compass]], [[AR layout and areas]]
- [[Map and AR model]], [[Map geometry]]
- [[How maps work]]
