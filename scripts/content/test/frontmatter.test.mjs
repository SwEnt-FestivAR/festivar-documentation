// Tests for lib/frontmatter.mjs. Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeDuplicateKeys } from "../lib/frontmatter.mjs";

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
