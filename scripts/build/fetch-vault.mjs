// Step 2: get a fresh, read-only copy of the Obsidian vault.
//
// The FestivAR repository is cloned with its full commit history (the dates of each note
// are read from it, see scripts/content/steps/dates.mjs) but without the contents of files
// outside the vault folder (partial clone and sparse checkout), so the clone stays small.
// It is deleted and cloned again on every run, so it always matches the remote branch.
// Nothing is ever written back to FestivAR.

import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { git, log } from "./run.mjs";

/**
 * @param {string} dir where the clone goes
 * @param {{ VAULT_REPO: string, VAULT_BRANCH: string, VAULT_DIR: string }} env
 */
export function fetchVault(dir, { VAULT_REPO, VAULT_BRANCH, VAULT_DIR }) {
  log(`Cloning ${VAULT_REPO} (${VAULT_BRANCH}), folder ${VAULT_DIR}`);
  rmSync(dir, { recursive: true, force: true });
  git(["clone", "-q", "--filter=blob:none", "--no-checkout", "--branch", VAULT_BRANCH, VAULT_REPO, dir]);
  git(["-C", dir, "sparse-checkout", "set", "--cone", VAULT_DIR]);
  git(["-C", dir, "checkout", "-q", VAULT_BRANCH]);
  if (!existsSync(path.join(dir, VAULT_DIR))) throw new Error(`${VAULT_DIR} not found in ${VAULT_REPO}`);
  log(`Vault at commit ${git(["-C", dir, "rev-parse", "--short", "HEAD"], { quiet: true })}`);
}
