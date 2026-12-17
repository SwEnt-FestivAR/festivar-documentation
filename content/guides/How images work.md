---
description: "The three kinds of images (event pictures, profile pictures, chat images), where the files live, and the order of upload and delete."
tags: [guide]
---
Images appear in three places: the picture of an event, the profile picture of a user,
and images sent in a chat. In each case the file lives in file storage, and the event,
the user or the message keeps only its URL.

## Where images live

```nest
Storage {files}
  image
    events :: event pictures
    pfp :: profile pictures
    chat :: images sent in chats
      one file per image, named by a random id :: e.g. 3f2c….jpg
Database
  Event :: imageUrl
  User :: profilePictureUrl
  Chat message :: imageUrl, next to its text
```

## Adding or changing an image

```flow
Pick a photo -> Copy it to a temporary file -> Upload -> Keep the URL in the object -> Save the object
Save the object -[a new image replaced one]-> Delete the old file
Save the object -[fails]-> Delete the file just uploaded :: no orphan file is left
```

The photo picker gives a link to a file the app may not keep, so the screen first copies
it to the app's cache. On the edit event form, the old picture is deleted only when the
form is saved, so leaving without saving keeps it.

An image is at most 10 MB, checked in the app before the upload and again by the storage
rules (see [[How the security rules work]]).

Images are shown with Glide, straight from their URL. Tapping an image of a chat, or the
picture on the event details, opens it full screen.

## In the code

**The interface.** `ImageStorage`, reached as `dataRepository.imageStorage`, has two calls
that matter:

- `suspend fun upload(image: StoredImage, subFolder: String): String` uploads the file into
  `image/<subFolder>/` and returns its download URL. `StoredImage(file, mimeType)` wraps the
  local file; without a MIME type it is guessed from the name, else `image/png`.
- `suspend fun delete(imageUrl: String)` removes a file. A blank URL or a missing file is
  not an error.

Both throw `IOException` when storage cannot be reached. `ImageStorageFirebase` is the
real one; `ImageStorageLocal` does nothing and returns the file's own URI, for tests and
previews.

**The order to follow**, as the event, profile and chat code does:

1. copy the picked image to a temporary file (`File.createTempFile(..., cacheDir)`);
2. `upload` it, with the sub-folder of its kind (`"events"`, `"pfp"` or `"chat"`);
3. put the URL in the object and save it with its repository;
4. if that save fails, `delete` the file you just uploaded;
5. once the new one is saved, `delete` the old URL, if there was one.

Catch `CancellationException` apart and rethrow it, as everywhere with coroutines. If the
old file cannot be deleted, the new image stays: the change already worked.

**Showing an image.** While it loads and when it fails, draw `ImageLoading` and
`ImageFailure` (`ui/components/states`), as the events overview and the event details do.

**Offline.** An upload is never kept for later: it needs the connection. Firebase would
retry it for 10 minutes; `StorageRetries` cuts that to 30 seconds, so the screen shows
its error and a retry quickly. Offline, the buttons that pick or send an image are greyed out. A
cancelled upload (the user leaves the screen) cancels the Firebase upload too, so no file
lands without its URL kept (see [[How offline mode works]]).

## Read more

- [[Event form and image handling]], [[Chat image attachments]], [[Profile screen]]
- [[How data is saved]]
