// Tests for lib/frontmatter.mjs. Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { addMissingFields, mergeDuplicateKeys, readField } from "../lib/frontmatter.mjs";

test("merges a repeated key into a list at its first place", () => {
  const source = "---\nco-authored-by: A <a@x>\nco-authored-by: B <b@x>\ntags: [t]\n---\n# Body\n";
  const { text, changed } = mergeDuplicateKeys(source);
  assert.equal(changed, true);
  assert.equal(text, '---\nco-authored-by: ["A <a@x>", "B <b@x>"]\ntags: [t]\n---\n# Body\n');
});

test("keeps quoted values as they are", () => {
  const { text } = mergeDuplicateKeys("---\na: 'x'\na: \"y\"\n---\n");
  assert.match(text, /^a: \['x', "y"\]$/m);
});

test("leaves valid frontmatter and notes without frontmatter alone", () => {
  for (const source of ["---\na: 1\nb: 2\n---\nbody", "no frontmatter"]) {
    assert.deepEqual(mergeDuplicateKeys(source), { text: source, changed: false });
  }
});

test("readField reads a top-level value without its quotes", () => {
  const source = '---\ntitle: "How: roles"\nnoun: guide\n---\nBody\n';
  assert.equal(readField(source, "title"), "How: roles");
  assert.equal(readField(source, "noun"), "guide");
  assert.equal(readField(source, "missing"), undefined);
  assert.equal(readField("No frontmatter", "title"), undefined);
});

test("addMissingFields adds fields and keeps the ones already set", () => {
  const source = "---\ncreated: 2020-01-01\n---\nBody\n";
  const text = addMissingFields(source, { created: "2026-01-01", modified: "2026-02-01" });
  assert.equal(text, '---\ncreated: 2020-01-01\nmodified: "2026-02-01"\n---\nBody\n');
  assert.equal(addMissingFields("Body\n", { a: "b" }), '---\na: "b"\n---\nBody\n');
});
