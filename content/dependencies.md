---
title: Dependencies
description: "Every library, online service and build tool of the FestivAR app, by category, with what it is used for."
tags: [reference]
---
Every library the app declares, from `gradle/libs.versions.toml` and `app/build.gradle.kts`,
grouped by what it is used for. Versions are the ones on `main`.

## Firebase and accounts

| Library | Version | Used for |
| --- | --- | --- |
| Firebase BoM | 34.19.0 | Keeps the versions of every Firebase library in step. |
| Firebase Authentication | from the BoM | Accounts: email and password, Google, guest accounts. |
| Cloud Firestore | from the BoM | The database: events, tasks, users and chats. |
| Firebase Storage | from the BoM | Files: images and the audio of voice notes. |
| Credential Manager (`credentials`, `credentials-play-services-auth`) | 1.6.0 | Shows the Android account picker for "Continue with Google". |
| Google ID (`googleid`) | 1.2.1 | Asks Google for the sign-in token the picker returns. |

## Interface (Jetpack Compose)

| Library | Version | Used for |
| --- | --- | --- |
| Compose BoM | 2026.08.00 | Keeps the versions of every Compose library in step. |
| Compose UI, UI graphics | from the BoM | The base of every screen: layouts, drawing, input. |
| Material 3 | from the BoM | The components and the theme: buttons, fields, dialogs, colors. |
| Material icons extended | from the BoM | The full set of Material icons. |
| UI tooling, tooling preview | from the BoM | The `@Preview` of screens in Android Studio. |
| Activity Compose | 1.13.0 | Puts Compose in `MainActivity`; also the system pickers (photos, permissions). |
| Lifecycle ViewModel Compose | 2.11.0 | `viewModel { ... }`: one view model per screen. |
| Navigation Compose | 2.10.2 | The NavHost, routes and back stack (see [[How navigation works]]). |
| Glide Compose | 1.0.0-beta10 | Loads images from their URL: avatars, event pictures, chat images. |

## AndroidX and Android

| Library | Version | Used for |
| --- | --- | --- |
| Core KTX | 1.19.0 | Kotlin helpers over the Android APIs. |
| Core SplashScreen | 1.2.0 | The splash screen at start-up. |
| AppCompat | 1.8.0 | The base class and XML themes of `MainActivity` and `SettingsActivity`; also switches the app's language. |
| Material Components | 1.14.0 | Material widgets for XML views. The screens themselves use Compose's Material 3. |
| Lifecycle runtime KTX, runtime Compose | 2.11.0 | Coroutines tied to a screen's life, and reading state flows in Compose. |
| Preference KTX | 1.2.1 | The settings screen: theme, language, notifications, account deletion. |

## Maps and places

| Library | Version | Used for |
| --- | --- | --- |
| Maps Compose | 9.0.1 | The Google map as a Compose component (see [[How maps work]]). |
| Play services Maps | 20.0.0 | The Google Maps SDK that Maps Compose draws with. |
| OkHttp | 5.5.0 | The HTTP calls to Nominatim, to search places by name. |

## Augmented reality

| Library | Version | Used for |
| --- | --- | --- |
| ARCore | 1.57.0 | Google's AR: tracking the phone, finding the ground, anchors (see [[How AR works]]). |
| SceneView AR (`arsceneview`) | 4.70.0 | Draws the camera, the planes and 3D objects over ARCore in Compose. |

## Services the app talks to

Not libraries but online services, reached through the libraries above. They are not in
the Gradle files, but the app does not work without them.

| Service | Reached with | Used for |
| --- | --- | --- |
| Firebase (the project of `google-services.json`) | the Firebase libraries | Accounts, the Firestore database and file storage. |
| Nominatim (OpenStreetMap) | OkHttp | Finding a place by name for the location field. Free, no key, at most one request per second (see [[How maps work]]). |
| Google Maps Platform | Maps Compose, Play services Maps | Drawing the map tiles. Needs the Maps key of the build's secrets. |
| Google sign-in | Credential Manager, Google ID | "Continue with Google". |
| Google Play Services for AR | ARCore | Installed on the phone, required for AR; the app offers to install it (see [[How AR works]]). |

## Tests

| Library | Version | Used for |
| --- | --- | --- |
| JUnit 4 | 4.13.2 | The test framework of the unit tests. |
| AndroidX JUnit, Espresso | 1.3.0, 3.7.0 | Running tests on a device or emulator. |
| Compose UI test (`ui-test-junit4`, `ui-test-manifest`) | from the BoM | Finding and clicking Compose elements in tests, by test tag. |
| Kaspresso, Kaspresso Compose | 1.6.1 | Readable, retried UI tests on top of Espresso and Compose tests. |
| MockK, MockK Android | 1.14.11 | Fakes of classes and interfaces in tests. |
| Robolectric | 4.16.1 | Runs Android code in plain unit tests, without an emulator. |
| kotlinx-coroutines-test | 1.10.1 | Controls time and coroutines in tests (`runTest`). |

## Build tools

| Plugin | Version | Used for |
| --- | --- | --- |
| Android Gradle Plugin | 9.3.0 | Builds the app. |
| Kotlin and its Compose compiler plugin | 2.3.0 | Compiles Kotlin and the `@Composable` functions. |
| Google services (`com.google.gms.google-services`) | 4.5.0 | Reads `google-services.json` to connect the app to its Firebase project. |
| Secrets Gradle plugin | 2.0.1 | Passes the Google Maps key from a local, untracked file into the app. |
| ktfmt | 0.27.0 | Formats the Kotlin code the same way for everyone. |
| JaCoCo | with Gradle | Measures test coverage. |
| SonarQube | 7.5.0.8588 | Sends the code and its coverage to SonarCloud for quality checks. |
