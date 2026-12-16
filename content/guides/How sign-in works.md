---
description: "The three ways to sign in (email, Google, anonymous), the profile every account gets, and upgrading a guest account."
tags: [guide]
---
Accounts are handled by Firebase Authentication. Whatever the way in, every account also
gets a **profile** (a `User`) in the database, which is what the rest of the app reads.

## Three ways in

```flow
Login -[email and password]-> Signed in
Login -[Google]-> Signed in
Login -[continue without an account]-> Signed in as a guest :: an anonymous Firebase account
Sign up -[email, password of 8+ characters, typed twice]-> Signed in
```

The sign-up button stays disabled until the email looks valid and both passwords match.
Leaving a sign-up form with something typed in it asks for a confirmation first.

```nest
An account
  Firebase account {Authentication} :: id, email, guest or not
  Profile {users} :: same id as the account
    name and surname :: guessed from the email, e.g. sara.keller@… gives Sara Keller
    joined events, assigned tasks
    profile picture
```

Every sign-in makes sure the profile exists and creates it if needed; if that fails, the
user is signed out again. A brand-new email account whose profile cannot be created is
deleted, so no account is left without a profile. Continuing as a guest first shows a
warning.

## Guests

A guest (anonymous account) can use the app, but **cannot create events**. Its profile has
no email, so its name is "Unknown" until it is edited.

```flow
Guest -[sign up or Google, from the profile]-> Full account :: same id, so events and tasks are kept
```

Upgrading links the new email or Google account to the guest account instead of creating a
new one: the id stays the same, so nothing the guest joined is lost.

## Staying signed in

The sign-in gate in front of every screen watches the account and sends anyone who signs
out back to the login. See [[How navigation works]].

## In the code

Everything goes through `AuthRepository`, reached as `dataRepository.authRepository`:

| Call | Does |
| --- | --- |
| `signInWithEmailAndPassword(email, password)` | signs in |
| `signUpWithEmailAndPassword(email, password)` | creates the account, or upgrades a guest |
| `signInWithGoogle(credential)` | signs in with the credential from Credential Manager |
| `signInAnonymous()` | creates a guest account |
| `forgotPassword(email)` | sends the reset email |
| `signOut()` | signs out |

Each returns a `Result`: check `isSuccess` or use `onFailure` rather than catching. A
failure holds an `AuthException` that says why, so the screen can show the right message:

| Exception | When |
| --- | --- |
| `InvalidCredentialsException` | wrong email or password, or no such account |
| `WeakPasswordException` | the password is too weak (sign-up) |
| `EmailAlreadyUsedException` | an account already uses this email (sign-up) |
| `NoNetworkException` | the phone is offline; the buttons are greyed out offline anyway |

The profile in `users` is created by the repository itself (`AuthRepositoryFirebase`), so a
screen never calls `usersRepository.addUser` after a sign-in.

**Who is signed in.** `authRepository.currentUser` is the account now, or `null`;
`currentUserFlow` gives every change. On a screen, do not read them: put the route inside
`RequireSignedIn` and use the user it hands you (see [[How navigation works]]). The user's
id is `firebaseUser.uid`, the same as the profile's `uid`.

**Google.** The Google button gets a credential through Android's Credential Manager
(`GoogleSignInHelper`), then passes it to `signInWithGoogle`.

## Read more

- [[Authentication]], [[Log in]], [[Sign up]], [[Forgot password]], [[Signed-in gate]]
- [[Authentication model]], [[Users model]], [[Profile and users]]
