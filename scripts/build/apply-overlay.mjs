// Step 4: copy this repository's site files over the Quartz checkout.
//
//   quartz.config.yaml  -> the site configuration (extends Quartz's default)
//   quartz/static/      -> logo and favicon, served under static/
//   quartz/styles/      -> custom.scss and the partials it imports
//
// Only these paths are copied: Quartz's own code is never modified.

import { cpSync } from "node:fs";
import path from "node:path";
import { log } from "./run.mjs";

/**
 * @param {string} root this repository
 * @param {string} quartzDir the Quartz checkout
 */
export function applyOverlay(root, quartzDir) {
  log("Applying site config, static files and styles");
  cpSync(path.join(root, "quartz.config.yaml"), path.join(quartzDir, "quartz.config.yaml"));
  for (const folder of ["static", "styles"]) {
    cpSync(path.join(root, "quartz", folder), path.join(quartzDir, "quartz", folder), { recursive: true });
  }
}
