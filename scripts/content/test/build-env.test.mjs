// Tests for scripts/build/env.mjs: reading site.env.
// Run with: npm test

import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { loadSiteEnv } from "../../build/env.mjs";
import { writeTree } from "./fixtures.mjs";

const VALID = "QUARTZ_REPO=q\nQUARTZ_REF=abc\nVAULT_REPO=v\nVAULT_BRANCH=main\nVAULT_DIR=vault\n";
const envFile = (text) => path.join(writeTree({ "site.env": text }), "site.env");

test("reads KEY=value lines and skips comments and blank lines", () => {
  const env = loadSiteEnv(envFile(`# pinned inputs\n\n${VALID.replace("\n", "\r\n")}`));
  assert.equal(env.QUARTZ_REF, "abc");
  assert.equal(env.VAULT_DIR, "vault");
});

test("refuses a line that is not KEY=value", () => {
  assert.throws(() => loadSiteEnv(envFile(`${VALID}rm -rf /\n`)), /invalid line/);
});

test("refuses a file without a required key", () => {
  assert.throws(() => loadSiteEnv(envFile("QUARTZ_REPO=q\n")), /missing QUARTZ_REF/);
});

test("the repository's own site.env is valid", () => {
  assert.ok(loadSiteEnv().QUARTZ_REF.length >= 40, "QUARTZ_REF is a full commit hash");
});
