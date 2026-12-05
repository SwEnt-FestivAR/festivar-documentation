---
description: "Where a place is stored, how it is searched by name, how it is shown on a map, and the geometry helpers for plans."
tags: [guide]
---
An event and a task can each have a **location**: a named place with coordinates. The app
finds places by name, stores the chosen one in the event or the task, and shows it on a
Google map. It does not read the GPS and asks for no location permission.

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
```

The search uses Nominatim, the free OpenStreetMap search. Its rules ask for at most one
request per second, so the app waits when the user types fast. No API key is needed.

## Showing it

```nest
Map components {ui/components/map}
  MapCard :: small read-only map with a pin, on event and task details
  FullScreenMap :: opened from the card
  FestivarMap :: the Google map both use
  MapPin :: the pin, one look per kind
  LocationSearchField :: the field with suggestions, in the forms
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
to a fake and call `reset()` afterwards. It is not part of `DataRepository`.

**Showing a map.** For a stored place, use `MapCard` on a details screen; it opens
`FullScreenMap`. Forms use `LocationSearchField`. The Google Maps key comes from the
build's secrets (the secrets Gradle plugin), not from the code.

**Geometry for plans** (`model/map/geometry/`), all plain Kotlin and unit tested, for
later features that draw a site:

| Function | Gives |
| --- | --- |
| `toLocal(origin, position)`, `toGeo(origin, local)` | GPS ↔ metres east and north of an origin |
| `distanceMeters(a, b)` | distance in metres, for GPS or local positions |
| `polygonArea`, `polygonCentroid`, `polygonContains`, `isSimplePolygon` | areas of a site |
| `rectangleCorners` | the corners of a turned rectangle |
| `simplifyPath`, `filterGpsSamples` | cleaner paths from GPS samples |
| `barycenter(positions)` | the centre of several places, to centre a map |

A task can also hold a `TaskSpot` (a structure of the site, or `x`, `y` on its plan). It is
stored, but no screen sets it yet.

## Read more

- [[Event and task maps]], [[Location search]]
- [[Map and AR model]], [[Map geometry]]
- [[How AR works]]
