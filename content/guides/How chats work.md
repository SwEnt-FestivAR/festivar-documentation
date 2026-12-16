---
description: "The chats of an event, the general chat everyone can use, smaller crew chats, the My chats tab, and what a message holds."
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
            text :: up to 1000 characters, with an optional image
            voice :: a voice message, recorded in the conversation
```

Messages are not a separate collection: they are a list inside the chat document, and
sending one rewrites that list in a single transaction.

## Who can do what

```flow
Staff -[see the chats of the event]-> Chats overview
Staff manager -[create, edit or delete a crew chat]-> Chat details :: Admin and Owner too
Chat member -[write]-> Conversation :: everyone, in the general chat
```

The overview shows the general chat under "Everyone", then the crew chats the user is a
member of under "Your chats". The **My chats** tab of the bottom bar lists every event of
the user that has a chat they can see, the most recent message first. The chat details
screen shows the members; from its menu a staff manager edits the name and members of a
crew chat, or deletes it with its messages. The general chat cannot be edited or deleted.
Leaving the form with unsaved changes asks for a confirmation first.

In a conversation, holding one of your own messages offers to delete it, which needs the
connection. Tapping an image opens it full screen.

## Sending and receiving

```flow
Type a message -> Send -> Added to the chat in a transaction
Pick an image -> Upload to storage -> Send a message with its URL
Hold the microphone -> Recording ready -[send]-> Upload to storage :: audio/chat/chatId -> Send a voice message with its URL
The conversation -[every 3 seconds]-> Reads the chat again :: there is no live listener
```

## In the code

**The repository may be missing.** `dataRepository.chatRepository` is a
`ChatRepository?`, `null` when no chat storage is configured: check it before use.

| To... | Call |
| --- | --- |
| create a chat | `dataRepository.createChat(chat)`, which also adds its id to the event |
| delete it | `dataRepository.deleteChat(chatId)`, which also deletes its voice files |
| send a message | `chatRepository.addMessage(chatId, message)` |
| delete a message | `dataRepository.deleteMessage(chatId, messageId)`, which also deletes its voice file |
| add or remove a member | `chatRepository.addMember(chatId, uid)`, `removeMember(chatId, uid)` |
| read | `getChat(chatId)`, `getChatsForEvent(eventId)` |

**A message** is `ChatMessage(messageId, authorId, sentAt, content)`. The content is
`MessageContent.Text(text, imageUrl)` or `MessageContent.Voice(voiceNote)`; use a `when`
on it to draw a message. An image is uploaded first, then sent as a text with its
`imageUrl` (see [[How images work]]). A voice message is uploaded with
`audioRepository.upload(audio, chatId, subFolder = "chat")`, then sent as a `Voice`; the
recorder and the player are the ones of [[How voice notes work]].

**Offline.** A message sent offline waits on the phone and is sent on reconnect, in order;
`waitingMessages(chatId)` gives the ones still waiting, so the conversation shows them at
once. A voice message or an image needs the connection (see [[How offline mode works]]).

**Reading new messages.** Nothing listens for changes: the conversation asks again every
3 seconds. A new screen that shows messages should do the same, or reload when it comes back
to the front.

## Read more

- [[Chat]], [[Chats overview]], [[My chats]], [[Chat details]], [[Create chat]], [[Edit chat]], [[Chat conversation]], [[Chat image attachments]]
- [[Chat model]]
- [[How roles work]]
