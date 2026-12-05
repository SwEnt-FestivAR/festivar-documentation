// Builds the site into .build/public. Used both locally and by the GitHub Actions workflow.
//
//   npm run build    build once
//   npm run serve    build, then serve on http://localhost:8080 and rebuild on change
//
// Any argument is passed on to `quartz build` (npm run serve passes --serve).
//
// Steps, one module each in scripts/build/:
//   1. fetch-quartz     pinned Quartz checkout + npm ci
//   2. fetch-vault      fresh clone of the FestivAR vault
//   3. prepare          assemble content/ of this repository and the vault into
//                       .build/content: fix the notes, draw diagrams, make cards
//                       (scripts/content/)
//   4. apply-overlay    copy config, logo and styles into Quartz
//   5. install-plugins  link plugins/ into Quartz
//   6. quartz build

import { rmSync } from "node:fs";
import path from "node:path";
import { applyOverlay } from "./build/apply-overlay.mjs";
import { BUILD_DIR, PATHS, ROOT, loadSiteEnv } from "./build/env.mjs";
import { fetchQuartz } from "./build/fetch-quartz.mjs";
import { fetchVault } from "./build/fetch-vault.mjs";
import { installPlugins } from "./build/install-plugins.mjs";
import { log, quartz, run } from "./build/run.mjs";

const env = loadSiteEnv();

fetchQuartz(PATHS.quartz, env);
fetchVault(PATHS.vault, env);

log("Preparing content");
run(process.execPath, [
  path.join(ROOT, "scripts", "content", "prepare.mjs"),
  "--site", path.join(ROOT, "content"),
  "--vault-repo", PATHS.vault,
  "--vault-folder", env.VAULT_DIR,
  "--repo", ROOT,
  "--out", PATHS.content,
]);

applyOverlay(ROOT, PATHS.quartz);
installPlugins(ROOT, PATHS.quartz);

log(`Building site into ${path.relative(ROOT, PATHS.output) || BUILD_DIR}`);
rmSync(PATHS.output, { recursive: true, force: true });
quartz(PATHS.quartz, ["build", "--directory", PATHS.content, "--output", PATHS.output, ...process.argv.slice(2)]);
