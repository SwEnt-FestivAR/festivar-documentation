---
description: "How screens are wired together: one NavGraph per feature, one Navigator per screen, and the routes of AppScreens."
tags: [guide]
---
Navigation in FestivAR rests on three things: **routes**, written in `AppScreens`; one
**NavGraph** per feature, which says which screen each route shows; and one **Navigator**
per screen, which says where the screen can go next. Screens themselves never navigate.

## The three pieces

- **`AppScreens`** (in `navigation/`) is an enum with one name per screen (`TaskDetails`,
  `EditTask`, ...). For screens that take arguments it also has a function that builds the
  route, such as `AppScreens.editTask(taskId)` → `"EditTask/abc123"`. Routes are always built
  through these functions, never typed by hand.
- **A NavGraph** is a function `NavGraphBuilder.taskGraph(...)` in the feature's folder
  (`navigation/task/TaskNavGraph.kt`). For each route it declares a `composable(...)` that
  reads the arguments, creates the view model and draws the screen. There are six:
  `authGraph`, `eventGraph`, `taskGraph`, `announcementGraph`, `chatGraph` and
  `profileGraph`.
- **A Navigator** is a small class next to the graph (`TaskDetailsNavigator`), built with the
  `navController`. It holds one lambda per way out of the screen: `onBack`, `onEdit`,
  `onTaskDeleted`, ... The graph passes these lambdas to the screen.

```nest
FestivAR :: the root, creates the navController
  NavHost :: all routes in one flat graph
    taskGraph :: one per feature, all added to the same NavHost
      composable("TaskDetails/{taskId}")
        TaskDetailsNavigator :: onBack, onEdit, onTaskDeleted
        RequireSignedIn :: draws the screen only for a signed-in user
          TaskDetailsScreen :: receives plain lambdas, never the navController
```

So a screen only knows "call `onEdit(taskId)` when the edit button is tapped". The
Navigator decides that this means `navController.navigate(AppScreens.editTask(taskId))`.
Screens stay easy to test and to preview, since they need no navigation at all.

## Adding a screen

1. Add its name to `AppScreens`, and a route function if it takes arguments.
2. In the feature's NavGraph, add a `composable(route = ..., arguments = ...)` for it.
3. Wrap the screen in `RequireSignedIn`, unless it is one of the sign-in screens.
4. Create a Navigator for every way the screen can leave, and pass its lambdas to the screen.
   A screen whose only way out is "back" can use an inline `{ navController.popBackStack() }`
   instead.
5. If the bottom bar should show on it, add it to `bottomBarStateFor` (see below).

A navigator looks like this:

```kotlin
class TaskDetailsNavigator(
    private val navController: NavHostController,
    private val backStackEntry: NavBackStackEntry,
) {
  val onBack: () -> Unit = {
    if (navController.currentBackStackEntry == backStackEntry) navController.popBackStack()
  }
  val onTaskDeleted: () -> Unit = { navController.popBackStack() }
  val onEdit: (taskId: String) -> Unit = { taskId ->
    navController.navigate(AppScreens.editTask(taskId)) { launchSingleTop = true }
  }
}
```

`launchSingleTop` keeps a double tap from opening the same screen twice. The check on
`backStackEntry` does the same for "back": a second tap, while the screen is already leaving,
does not also close the screen under it. Navigators with many ways out, such as
`EventDetailsNavigator`, put that check in a private `whileCurrent { ... }` used by each of them.

## The sign-in gate

`RequireSignedIn` wraps every screen that needs an account. It watches who is signed in:
while someone is, it draws the screen and hands it that user; as soon as nobody is, it
opens the login and clears the history, so "back" cannot return to a screen that needs an
account. The app starts on the events overview when someone is already signed in, else on
the login. What a signed-in person may *do* in an event is decided by their role: see
[[How roles work]].

## The bottom bar

The bar is drawn once, by the root, around the NavHost, not by each screen. It has four
tabs: Events, My tasks, My chats and Profile. The selected tab is never stored:
`bottomBarStateFor` works it out from the current route each time, and returns nothing on
screens without a bar (forms, sign-in, a chat, announcements, maps, AR). Task details is shown under My tasks when
its route says `from=MY_TASKS`, else under Events. Tab taps go through
`BottomBarNavigator`, which also brings a tab back to its first screen when it is tapped
again.

## Read more

- [[Navigation and app shell]], [[Navigation graph]], [[Bottom bar]], [[App startup]]
- [[Signed-in gate]]
- [[How screens work]]
- [[How sign-in works]]
