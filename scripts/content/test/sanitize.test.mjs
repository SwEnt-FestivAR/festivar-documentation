// Tests for lib/sanitize.mjs. Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeMarkdown } from "../lib/sanitize.mjs";

test("escapes dangerous tags in prose", () => {
  const { text, changed } = sanitizeMarkdown("a <script>alert(1)</script> <iframe src=x>");
  assert.equal(text, "a &lt;script>alert(1)&lt;/script> &lt;iframe src=x>");
  assert.equal(changed, true);
});

test("removes inline event handlers", () => {
  const { text } = sanitizeMarkdown('<img src="x" onerror="alert(1)" onload=go()>');
  assert.doesNotMatch(text, /\son[a-z]+=/i);
});

test("blocks javascript: URLs", () => {
  assert.equal(sanitizeMarkdown("[x](javascript:alert(1))").text, "[x](blocked-javascript:alert(1))");
});

test("leaves inline code and fenced code untouched", () => {
  const source = "`<script>` and `List<Event>`\n```html\n<script>kept()</script>\n```";
  assert.deepEqual(sanitizeMarkdown(source), { text: source, changed: false });
});

test("leaves ordinary notes unchanged", () => {
  const source = "# Title\n\nSee [[Events]] and <kbd>Ctrl</kbd>.";
  assert.equal(sanitizeMarkdown(source).changed, false);
});
