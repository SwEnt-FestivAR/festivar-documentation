---
description: "Where a place is stored, how it is searched by name or pinned on a map, the maps of events and tasks, the layout of the site, and the geometry helpers."
tags: [guide]
---
An event and a task can each have a **location**: a named place with coordinates. The app
finds places by name, or lets the user pin a task on a map, stores the chosen place in the
event or the task, and shows it on a Google map. It does not read the GPS and asks for no
location permission.

## What a location is

```nest
Event {events}
  location :: optional
    name :: e.g. "Parc de Vidy, Lausanne, Vaud"
    position
      latitude
      longitude
Task {tasks}
  location :: optional, same shape
```

There is no collection of places: a location is saved inside its event or task.

## Choosing a place

```flow
Type in the location field -> Search by name {Nominatim} -> Suggestions -[pick one]-> Saved with the form
Task details without a place -[Pin it]-> Map of the task :: tap where it is, type a name -[Place here]-> Saved
```

The search uses Nominatim, the free OpenStreetMap search. Its rules ask for at most one
request per second, so the app waits when the user types fast. No API key is needed. Only
a member who may edit the task can pin it.

## The maps

```flow
Event details -> Map card :: the event pin and the task pins -[tap]-> Event map :: full screen
Event map -[chips]-> Open · My tasks · All :: which task pins show
Task details -> Map card :: the task pin -[tap]-> Task map :: full screen
```

The task pins are shown only to members who may see the tasks. Pins that would overlap
at the current zoom are drawn as one. On the event map, tapping a task pin opens a sheet that
lists its tasks, each with its start time, who is on it and an "Open" button.

## The layout of the site

Besides the map, an event can hold the **layout** of its site: the objects placed on it
(a stage, a tent, a bar...), grouped by area (a hall, the courtyard). They are placed and
seen in AR (see [[How AR works]]); the Google map does not draw them.

```nest
mapContents/eventId {mapContents}
  two collections, one document per item
    objects :: PlacedObject
      name :: at most 40 characters
      kind :: stage, tent, table, bar, barrier, other
      position :: metres east and north of the site's origin
      width, depth, height :: metres, at most 100
      rotation :: degrees clockwise from north
      area :: none for the default area
    areas :: SiteArea
      name :: unique in the event, at most 40 characters
```

## How it is built

```nest
Map components {ui/components/map}
  FestivarMap :: the Google map every screen uses, dark style in the dark theme
  MapCard :: small read-only map, on event and task details
  FullScreenMap :: a movable map with a back button
  MapPin :: the pin, one look for events, one for tasks
  LocationSearchField :: the field with suggestions, in the forms
  LocationScreen :: the screen that pins a place on a map
Event map {ui/event/map}
  EventMapScreen, EventMapViewModel :: the chips and the grouped pins
Task maps {ui/task}
  TaskMapScreen :: full-screen map of one task
  TaskLocationScreen :: Pin it
```

## In the code

**Storing a place.** `Location(name, position: GeoPosition)` refuses a blank name.
`toMap()` and `Location.fromMap(map)` give the stored shape. Repositories read the field
with `readStoredLocation(value, owner)`, which also accepts the plain-text locations of
older documents (read as no location).

**Searching.** `LocationRepository` is a one-function interface:
`suspend fun search(query: String): List<Location>`, most relevant first, empty for a
blank query, `IOException` when the service cannot be reached. Use the shared instance
`LocationRepositoryProvider.repository`: the one-second wait is per instance, so a second
`NominatimLocationRepository` would break it. Tests set `LocationRepositoryProvider.repository`
to a fake and call `reset()` afterwards. It is not part of `DataRepository`. A form view
model with a location field extends `LocationFormViewModel`, which runs the search, and
implements `setLocation(query, selectedPlace)`.

**Pinning on a map.** A new pin screen extends `LocationViewModel` and implements three
things: `subject` (for the logs), `loadCameraCenter()` (where the map starts, `null` if
the user may not set the place) and `saveLocation(location)`. The screen itself is
`LocationScreen(viewModel, kind, ...)`, where `kind` holds the texts and the pin.
`TaskLocationScreen` is the example. An event has one ready (`EventLocationViewModel`), but
no route opens it yet.

**Showing a map.** For a stored place, use `MapCard` on a details screen and open a
full-screen map from it. Put pins in the map's `content` with
`MapPin(position, MapPinKind.TASK)`. The Google Maps key comes from the build's secrets
(the secrets Gradle plugin), not from the code.

**The layout.** `PlacedObjectsRepository` and `SiteAreasRepository` (both reached through
`dataRepository`, both nullable) have `getObjects` / `getAreas`, `observeObjects` /
`observeAreas` (a live `Flow`), and add, edit or rename, delete. Add, rename and delete
areas through `dataRepository.addArea`, `renameArea` and `deleteArea`: they check that the
name is free and delete the objects of a deleted area. Both classes are immutable and check
their rules when built; bring any angle into 0–360 with `normalizeDegrees` first.

**Geometry for plans** (`model/map/geometry/`), all plain Kotlin and unit tested:

| Function | Gives |
| --- | --- |
| `toLocal(origin, position)`, `toGeo(origin, local)` | GPS ↔ metres east and north of an origin |
| `distanceMeters(a, b)` | distance in metres, for GPS or local positions |
| `polygonArea`, `polygonCentroid`, `polygonContains`, `isSimplePolygon` | areas of a site |
| `rectangleCorners` | the corners of a turned rectangle |
| `simplifyPath`, `filterGpsSamples` | cleaner paths from GPS samples |

A task can also hold a `TaskSpot` (a structure of the site, or `x`, `y` on its plan). It is
stored, but no screen sets it yet.

## Read more

- [[Event and task maps]], [[Location search]]
- [[Map and AR model]], [[Map geometry]]
- [[How AR works]]
