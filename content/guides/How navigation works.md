---
description: "How the app is put together on screen: one activity, one navigation graph, the sign-in gate and the three tabs of the bottom bar."
tags: [guide]
---
FestivAR is one Android activity showing one Compose navigation graph. Every screen is a
**destination** of that graph, reached by a route name such as `EventDetails/{eventId}`.

## The shell around the screens

```nest
MainActivity :: splash screen, saved theme and language, portrait only
  FestivAR :: the root composable, created once
    DataRepository :: one for the whole app, handed to every screen
    Scaffold
      Bottom bar :: three tabs, shown on six screens
      NavHost :: one flat graph of 22 destinations
        Sign-in screens {3} :: login, sign-up, forgotten password
        Event screens {6} :: overview, create, join, details, edit, AR view
        Task screens {5} :: overview, create, details, edit, my tasks
        Announcement screens {4} :: feed, create, details, edit
        Chat screens {3} :: overview, create, conversation
        Profile {1}
Settings :: a separate screen (its own activity), opened from the profile
```

Each feature registers its own destinations into the single graph; they are not nested
graphs. A screen gets everything it needs from its route arguments and from the one
`DataRepository`.

## The sign-in gate

Every destination outside the three sign-in screens is wrapped in a **gate**. The gate
watches the signed-in account: while there is one, it shows the screen; as soon as there
is none, it opens the login and clears the whole history, so "back" cannot return to a
screen that needs an account.

```flow
App start -[signed in]-> Events overview
App start -[no account]-> Login
Login -[signed in or signed up]-> Events overview :: the history is cleared
Any screen -[signed out]-> Login :: the gate notices it even while the screen is open
```

The gate only checks that someone is signed in. What that person may do in an event is
decided by their role, screen by screen: see [[How roles work]].

## From one screen to the next

Almost everything starts from an event.

```flow
Events overview -> Event details -> Tasks -> Task details -> Edit task
Event details -> Announcements -> Announcement details -> Edit announcement
Event details -> Chats -> Conversation
Event details -> AR view
Events overview -> Join event -[code accepted]-> Event details :: back skips the join screen
```

## The bottom bar

```nest
Bottom bar :: drawn once by the root, not by each screen
  Events tab :: events overview
    event details, event tasks, task details :: shown "nested" under the tab
  My tasks tab :: every task the user took, in all events
    task details :: when opened from here
  Profile tab
```

The selected tab is not stored: it is worked out from the current route every time. Task
details remembers where it was opened from (`from=MY_TASKS` or the event), so it keeps the
right tab. Tapping the selected tab while a nested screen is shown goes back to the tab's
first screen. The bar is hidden on forms, sign-in screens, chats, announcements and AR.

## Read more

- [[Navigation and app shell]], [[Navigation graph]], [[Bottom bar]], [[App startup]]
- [[Signed-in gate]]
- [[How sign-in works]]
