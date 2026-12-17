---
description: "Unit tests, tests on an emulator and end-to-end journeys, the Firebase emulators behind them, and what runs on each pull request."
tags: [guide]
---
FestivAR has two sets of tests. **Unit tests** run on the computer and are quick.
**Instrumented tests** run on an Android emulator, against a local copy of Firebase.

## The two sets

```nest
Unit tests {app/src/test}
  model :: the rules of events, tasks, roles, geometry...
  ViewModels :: with fake repositories
  some screens :: drawn without an emulator, thanks to Robolectric
Instrumented tests {app/src/androidTest}
  screens :: drawn and tapped on an emulator
  Firebase repositories :: against the Firebase emulators
  EndToEnd... :: whole journeys through the real app
  FirestoreRulesTest :: the security rules, run apart
```

No test touches the real Firebase project: the **Firebase emulators** stand in for
Authentication, Firestore and Storage on the computer.

## On each pull request

```flow
Pull request -> Unit checks :: formatting, Android Lint, unit tests, build
Pull request -> Instrumented tests :: first the security rules, then all the others
Both passed -> Sonar analysis :: code quality and test coverage, on SonarCloud
```

The same runs on every push to `main`. Another workflow, started by hand, builds an APK to
install on a phone.

## In the code

**Running them.** The instrumented tests need the Firebase CLI, in version 15: version 16 asks
for Java 25, while the project uses Java 21 (`npm install -g firebase-tools@15`).

| To... | Run |
| --- | --- |
| fix the formatting | `./gradlew ktfmtFormat` |
| run every quick check | `./gradlew check` |
| start the Firebase emulators | `firebase emulators:start --only auth,firestore,storage --config firebase.test.json` |
| run the instrumented tests, with these and an Android emulator running | `./gradlew connectedDebugAndroidTest` |

`.scripts/install-hooks` adds a git hook that checks the formatting before each commit.

**The security rules** are tested apart, since the other tests run with permissive ones. With
an Android emulator running, and the Firebase emulators stopped:

```sh
firebase emulators:exec --only auth,firestore,storage "./gradlew connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=com.android.festivar.model.firestore.FirestoreRulesTest -Pandroid.testInstrumentationRunnerArguments.firestoreRules=true"
```

**Faking the data.** Pass a `DataRepositoryLocal` to the ViewModel: it keeps everything in
memory, and any of its repositories can be replaced by one that fails on purpose. What is not
in `DataRepository` has its own replacement:

| To fake | Use |
| --- | --- |
| the connection | `ConnectivityRepositoryLocal`, or `DataRepositoryLocal(online = { false }, ...)` |
| the search of places | `LocationRepositoryProvider.repository` |
| whether the phone has AR | `ArSupportProvider.override` |
| the time | a `Clock`, or the `now` function, that many ViewModels take |

**Finding elements.** Tests find them by test tag, not by text, which changes with the
language. Each screen lists its tags in a `...TestTags` object.

**The rule for a new test.** Each one starts with a comment "Breaks if ...", which says in one
sentence what change of the app would turn it red. New code comes with its unit tests; the
full list of rules is in FestivAR's `AGENTS.md`.

**Not covered.** `ArCamera.kt` needs a real AR session, which no emulator gives, so it is left
out of the coverage (see [[How AR works]]).

## Read more

- [[How data is saved]], [[How the security rules work]]
- [[Dependencies]]: the test libraries and their versions
