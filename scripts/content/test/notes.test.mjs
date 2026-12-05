// Tests for lib/title.mjs and lib/git-dates.mjs.
// Run with: npm test

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { readGitDates } from "../lib/git-dates.mjs";
import { dropRepeatedTitle } from "../lib/title.mjs";
import { writeTree } from "./fixtures.mjs";

test("dropRepeatedTitle removes a first heading equal to the file name", () => {
  const { text, changed } = dropRepeatedTitle("---\na: 1\n---\n# Chat model\n\nBody.\n", "Chat model");
  assert.ok(changed);
  assert.equal(text, "---\na: 1\n---\nBody.\n");
});

test("dropRepeatedTitle keeps any other heading", () => {
  const source = "# Overview\n\nBody.\n";
  assert.deepEqual(dropRepeatedTitle(source, "Chat model"), { text: source, changed: false });
});

/** Runs git in `cwd` with a fixed identity and date, so the test needs no global config. */
function git(cwd, args, date) {
  const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  const identity = ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"];
  const result = spawnSync("git", [...identity, ...args], { cwd, env, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

test("readGitDates gives each file its first and last commit dates", () => {
  const repo = writeTree({ "vault/Note é.md": "one\n", "other.md": "x\n" });
  git(repo, ["init", "-q"]);
  git(repo, ["add", "."]);
  git(repo, ["commit", "-q", "-m", "first"], "2026-01-01T10:00:00Z");
  appendFileSync(path.join(repo, "vault", "Note é.md"), "two\n");
  git(repo, ["commit", "-q", "-am", "second"], "2026-02-01T10:00:00Z");

  const dates = readGitDates(repo, "vault");
  const note = dates.get("Note é.md") ?? dates.get("vault/Note é.md");
  assert.ok(note, `no dates for the note in ${JSON.stringify([...dates.keys()])}`);
  assert.equal(new Date(note.created).toISOString(), "2026-01-01T10:00:00.000Z");
  assert.equal(new Date(note.modified).toISOString(), "2026-02-01T10:00:00.000Z");
  assert.equal(dates.size, 1, "files outside the folder are left out");
});
