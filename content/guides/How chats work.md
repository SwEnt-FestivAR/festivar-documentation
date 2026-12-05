---
description: "The chats of an event, the general chat everyone can use, smaller crew chats, and what a message holds."
tags: [guide]
---
Each event has its own chats. Every event starts with one **general chat** open to all its
members, and members with enough rights can add smaller chats for a crew ("Bar",
"Stage").

## What a chat holds

```nest
Event
  chat ids :: the first one is the event's own id
    General chat {chats} :: created with the event, named "General"
      members :: empty, which means every member of the event may write
      messages
    Crew chat {chats} :: created later, with a name of up to 80 characters
      members :: the creator and at least one other event member
      messages :: saved inside the chat, oldest first
        Message
          author, sent at
          content
            text :: with an optional image
            voice :: a voice note; no screen sends one yet
```

Messages are not a separate collection: they are a list inside the chat document, and
sending one rewrites that list in a single transaction.

## Who can do what

```flow
Staff -[see the chats of the event]-> Chats overview
Staff manager -[create a crew chat]-> New chat :: Admin and Owner too
Chat member -[write]-> Conversation :: everyone, in the general chat
```

The overview shows the general chat under "Everyone", then the crew chats the user is a
member of under "Your chats".

## Sending and receiving

```flow
Type a message -> Send -> Added to the chat in a transaction
Pick an image -> Upload to storage -> Send a message with its URL
The conversation -[every 3 seconds]-> Reads the chat again :: there is no live listener
```

## Read more

- [[Chat]], [[Chats overview]], [[Create chat]], [[Chat conversation]], [[Chat image attachments]]
- [[Chat model]]
- [[How roles work]]
