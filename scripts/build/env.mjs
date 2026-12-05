// Paths of the build and the pinned inputs of site.env.
//
// site.env holds KEY=value lines. It is parsed, never executed: comments and blank lines
// are skipped and any other line must be a valid KEY=value.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path of this repository. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Where everything fetched or generated goes; BUILD_DIR in the environment overrides it. */
export const BUILD_DIR = path.resolve(process.env.BUILD_DIR ?? path.join(ROOT, ".build"));

export const PATHS = {
  quartz: path.join(BUILD_DIR, "quartz"),
  vault: path.join(BUILD_DIR, "vault"),
  content: path.join(BUILD_DIR, "content"),
  output: path.join(BUILD_DIR, "public"),
};

const REQUIRED = ["QUARTZ_REPO", "QUARTZ_REF", "VAULT_REPO", "VAULT_BRANCH", "VAULT_DIR"];

/**
 * Reads site.env.
 *
 * @param {string} [file] path of the file, site.env of this repository by default
 * @returns {Record<string, string>}
 */
export function loadSiteEnv(file = path.join(ROOT, "site.env")) {
  const env = {};
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(line);
    if (!match) throw new Error(`site.env: invalid line: ${line}`);
    env[match[1]] = match[2];
  }
  const missing = REQUIRED.filter((key) => !env[key]);
  if (missing.length) throw new Error(`site.env: missing ${missing.join(", ")}`);
  return env;
}
