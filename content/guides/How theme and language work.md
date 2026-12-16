---
description: "Light and dark theme, English and French: where the choice is kept, how it reaches every screen, and what to do when adding a colour or a text."
tags: [guide]
---
The app has a light and a dark theme, and speaks English and French. By default it follows
the phone; the user can choose otherwise in the settings, opened with the gear of the profile.

## From the setting to the screens

```nest
Settings screen :: two choices, each with "System default"
  Theme :: system, light, dark
  Language :: system, français, English
Kept on the phone :: not in the account, so nothing is sent to Firebase
```

```flow
Choose a theme -> Saved on the phone -> Night mode of the app -> AppTheme picks its colours
Choose a language -> Language of the app -> Android picks the texts
App starts -> The saved theme is applied, and the language Android holds for the app
```

From Android 13 on, the phone keeps a language for each app, and FestivAR uses that one:
changing it in the phone's own settings changes it in FestivAR too, and the settings screen
shows it. When Android holds none, the app starts in the language of the phone, whatever was
chosen before. Android 12 and earlier keep no language per app, and FestivAR does not turn on
AppCompat's own storage (`autoStoreLocales`), so there the choice does not outlive a restart.

## Colours and fonts

`AppTheme` wraps the whole app and gives Material 3 one of two colour schemes. The colours
never depend on the wallpaper. Two fonts come with the app: Bricolage Grotesque for titles,
Figtree for everything else. The Google map has its own dark style.

## Texts

```nest
res
  values :: English, used when a text has no translation
    strings_login.xml, strings_chat.xml... :: about one file per screen
  values-fr :: the same files, in French
```

## In the code

**A colour.** Use `MaterialTheme.colorScheme`, never a fixed colour, or the screen breaks in
one of the two themes. The colours of priorities and of task pins are not in Material: they
are extra properties of the scheme (`PriorityColors.kt`, `PinColors.kt`), which choose with
`isDark()`. Add a new pair there in the same way.

**A text style.** Use `MaterialTheme.typography`; the styles are defined in `Type.kt`, one for
each style of the Figma design.

**A text.** Add it to the file of its screen in `values` **and** in `values-fr`, and read it with
`stringResource`. A ViewModel keeps the id of a text, not the text, so that it follows the
language (see [[How screens work]]).

**Dates and times.** Use the functions of `ui/components/datetime` (`formatDate`, `formatTime`)
rather than your own format.

**The settings.** `SettingsActivity` is a screen of its own, not a route of the NavHost, and is
built with AndroidX Preference rather than Compose. `applySavedSettings(context)`, in
`SettingsFragment.kt`, applies the saved choices; `MainActivity` calls it at start.

**Previews.** Wrap them in `AppTheme { ... }`; pass `darkTheme = true` to see the dark one.

## Read more

- [[Settings]], [[Theme]], [[Profile screen]]
- [[Date and time components]]
