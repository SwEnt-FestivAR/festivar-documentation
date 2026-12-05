// Step 1: check out Quartz at the commit pinned in site.env and install its dependencies.
//
// The checkout is reused between local runs and only fetched again when QUARTZ_REF changes.
// Dependencies are installed with `npm ci`, i.e. exactly the versions of Quartz's own
// package-lock.json, so the build never resolves new package versions on its own.

import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { git, log, npm } from "./run.mjs";

/** The commit checked out in `dir`, or "" when there is none. */
function currentRef(dir) {
  try {
    return git(["-C", dir, "rev-parse", "HEAD"], { quiet: true });
  } catch {
    return "";
  }
}

/**
 * @param {string} dir where Quartz goes
 * @param {{ QUARTZ_REPO: string, QUARTZ_REF: string }} env
 */
export function fetchQuartz(dir, { QUARTZ_REPO, QUARTZ_REF }) {
  if (currentRef(dir) !== QUARTZ_REF) {
    log(`Fetching Quartz ${QUARTZ_REF}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    git(["init", "-q", dir]);
    git(["-C", dir, "remote", "add", "origin", QUARTZ_REPO]);
    git(["-C", dir, "fetch", "-q", "--depth", "1", "origin", QUARTZ_REF]);
    git(["-C", dir, "-c", "advice.detachedHead=false", "checkout", "-q", "FETCH_HEAD"]);
    if (currentRef(dir) !== QUARTZ_REF) throw new Error("Quartz checkout does not match QUARTZ_REF");
  }
  if (!existsSync(path.join(dir, "node_modules"))) {
    log("Installing Quartz dependencies (npm ci)");
    npm(["ci", "--no-audit", "--no-fund"], { cwd: dir });
  }
}
