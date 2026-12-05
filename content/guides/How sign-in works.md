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
Sign up -[email, password of 8+ characters]-> Signed in
```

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

## Read more

- [[Authentication]], [[Log in]], [[Sign up]], [[Forgot password]], [[Signed-in gate]]
- [[Authentication model]], [[Users model]], [[Profile and users]]
