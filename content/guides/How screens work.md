---
description: "The pattern every screen follows: a ViewModel that holds one state, a screen that draws it, how it loads and reloads, and how forms save and go back."
tags: [guide]
---
Every screen of FestivAR is built the same way, following **MVVM**: the *model* holds the data,
a *ViewModel* prepares it for one screen, and the *view*, a Compose function, draws it.
Once you know one screen, you can read the others.

## The three layers

```nest
One feature, for example My tasks
  View {ui/} :: draws the state, reports the taps; knows no repository
    MyTasksScreen :: connected to its ViewModel
  ViewModel {ui/} :: one per screen
    MyTasksUiState :: everything the screen shows, in one immutable object
    MyTasksViewModel :: its functions change the state
  Model {model/} :: shared by every screen
    DataRepository, Task, Event... :: the only place that knows Firebase
```

```flow
Tap -> ViewModel function -> Repository -> New state -> The screen redraws itself
```

Data goes one way. The screen never changes what it shows by itself: it calls a function of
the ViewModel, which publishes a new state, and Compose redraws what changed. ViewModels
depend on repository interfaces and never on a Firebase repository, so tests can pass a fake
one.

## Loading and reloading

```flow
Screen comes to the front -> refresh() -> Loading -[success]-> The data
Loading -[failure]-> An error and a Retry button :: what was already loaded stays on screen
```

Except for the AR view, nothing listens to the database: a screen reads again each time it
comes back to the front, when the user pulls it down, and for some lists when the connection
returns. Lists share one component, `RefreshableStateList`, which draws the first loading, the
error, the empty list and the items, so they all behave alike.

## Forms

```flow
Edit the fields -> Save -> Saving :: the fields and "back" are locked -[success]-> The form closes
Saving -[failure, or 15 s without an answer]-> Error above the button :: nothing typed is lost
Back -[something was typed]-> "Discard?" -[Discard]-> The form closes
```

Back is locked during a save because leaving would not stop it: the item could still appear
after the user chose to leave.

## In the code

**The state.** A ViewModel keeps a private `MutableStateFlow` and exposes it as a read-only
`StateFlow` named `uiState`. Put what can be computed from the state in the state, as a
property (`canSubmit`, `hasNoTasks`), not in the screen. Errors are string resource ids
(`@StringRes Int?`), so that they are translated; the text of an exception is never shown.

**Creating a ViewModel.** The NavGraph does it, inside `RequireSignedIn`, with
`viewModel { MyTasksViewModel(uid, dataRepository) }` (see [[How navigation works]]). The
screen receives it, with one lambda per way out.

**Work.** Launch it in `viewModelScope`, so that it stops when the screen is closed. Catch
`CancellationException` apart and rethrow it: it means the screen left, not that the work
failed.

**Shared pieces**, in `ui/components/`. Look there before drawing something new:

| Piece | Use it for |
| --- | --- |
| `RefreshableStateList` | any list or page that loads |
| `FormBackHandling` | "back" on a form: locked while saving, asks before losing changes (`FormDiscard`) |
| `FestivarTextField`, `FestivarFieldWithError` | fields, with their length limit and error |
| `FestivarPrimaryButton`, `FestivarBackButton`, `RetryButton` | the buttons; the first shows its own spinner |
| `FestivarConfirmDialog` | a question before something that cannot be undone |
| `NoticeSnackbar` | a short message at the bottom |
| `ImageLoading`, `ImageFailure` | what is drawn while an image loads, or when it fails |
| `OnlineOnly` | an action that needs the connection (see [[How offline mode works]]) |
| `rememberActionGuard` | an action that a double tap must not run twice |
| `ScreenSidePadding` | the 20 dp on both sides of a screen |

**Test tags.** Each screen lists the tags of its elements in an object such as
`SignUpScreenTestTags`, which the tests use to find them (see [[How the app is tested]]).

## Read more

- [[Shared components]], [[Refreshable state list]], [[Form back handling]], [[Form components]], [[State components]]
- [[How navigation works]], [[How data is saved]]
