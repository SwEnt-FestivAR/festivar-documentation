// Tests for lib/diagrams: the tree parser, the nest and flow renderers, and the block finder.
// Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { renderFlow } from "../lib/diagrams/flow.mjs";
import { renderDiagrams } from "../lib/diagrams/index.mjs";
import { renderNest } from "../lib/diagrams/nest.mjs";
import { parseItem, parseTree } from "../lib/diagrams/tree.mjs";

const count = (html, pattern) => (html.match(pattern) ?? []).length;

test("parseItem splits label, badge and note", () => {
  assert.deepEqual(parseItem("Task {Firestore} :: one per id"), {
    label: "Task",
    badge: "Firestore",
    note: "one per id",
  });
  assert.deepEqual(parseItem("Voice note"), { label: "Voice note", badge: undefined, note: undefined });
});

test("parseItem also takes a badge that ends the line, after the note", () => {
  assert.deepEqual(parseItem("Chats :: with their messages {chats}"), {
    label: "Chats",
    badge: "chats",
    note: "with their messages",
  });
  assert.deepEqual(parseItem("Task {tasks} :: kept {here} :: done"), {
    label: "Task",
    badge: "tasks",
    note: "kept {here} :: done",
  });
});

test("parseTree nests lines by indentation", () => {
  const [event, other] = parseTree("Event\n  Task\n    Voice note\n  Chat\nOther\n");
  assert.equal(event.label, "Event");
  assert.deepEqual(event.children.map((node) => node.label), ["Task", "Chat"]);
  assert.equal(event.children[0].children[0].label, "Voice note");
  assert.equal(other.children.length, 0);
});

test("renderNest draws boxes for parents and chips for leaves", () => {
  const html = renderNest("Event {db}\n  Task :: `id`\n");
  assert.match(html, /^<div class="dg dg-nest"/);
  assert.equal(count(html, /class="dg-node"/g), 1);
  assert.equal(count(html, /class="dg-node dg-leaf"/g), 1);
  assert.match(html, /class="dg-badge">db</);
  assert.match(html, /<code>id<\/code>/);
});

test("renderNest escapes HTML in labels", () => {
  assert.doesNotMatch(renderNest("<script>x</script>"), /<script>/);
});

test("renderFlow reads plain and labelled arrows", () => {
  const html = renderFlow("Idle -> Recording -[release]-> Sent :: done\nA -> B\n");
  assert.equal(count(html, /class="dg-row"/g), 2);
  assert.equal(count(html, /class="dg-step"/g), 5);
  assert.equal(count(html, /class="dg-arrow-label"/g), 1);
  assert.match(html, /class="dg-row-note">done</);
});

test("renderFlow keeps a hyphen that is not an arrow", () => {
  const html = renderFlow("Sign-in -> Home");
  assert.equal(count(html, /class="dg-step"/g), 2);
  assert.match(html, />Sign-in</);
});

test("renderDiagrams replaces nest and flow blocks only", () => {
  const source = "Text\n\n```nest\nA\n  B\n```\n\n```flow\nA -> B\n```\n\n```js\nA -> B\n```\n";
  const { text, count: drawn } = renderDiagrams(source);
  assert.equal(drawn, 2);
  assert.match(text, /dg-nest/);
  assert.match(text, /dg-flow/);
  assert.match(text, /```js\nA -> B\n```/);
});
