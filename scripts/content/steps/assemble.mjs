// Step 1: build the content folder Quartz reads, from two sources:
//
//   content/ of this repository   -> the root   (landing page, guides/)
//   the vault folder of FestivAR  -> notes/
//
// Both are copied, so later steps can edit freely without touching either source.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { listMarkdownFiles } from "../lib/files.mjs";

/** Fails when a page of this repository has the same file name as a vault note: a
 *  [[wikilink]] in the vault would then point to the wrong page. */
function assertNoNameClash(siteDir, vaultDir) {
  const names = (dir) => listMarkdownFiles(dir).map((file) => path.basename(file, ".md").toLowerCase());
  const vaultNames = new Set(names(vaultDir));
  const clashes = names(siteDir).filter((name) => name !== "index" && vaultNames.has(name));
  if (clashes.length > 0) {
    throw new Error(`Pages named like vault notes, rename them: ${clashes.join(", ")}`);
  }
}

/**
 * @param {{ out: string, site: string, vault: string, notesFolder: string }} paths
 *   out: folder to create; site: this repository's content/; vault: the vault folder;
 *   notesFolder: where the vault goes inside `out`
 */
export function assemble({ out, site, vault, notesFolder }) {
  assertNoNameClash(site, vault);
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(site, out, { recursive: true });
  fs.cpSync(vault, path.join(out, notesFolder), { recursive: true });
  // Quartz skips files ignored by git, looking for .gitignore files up to the enclosing
  // repository. The output lives in .build/, which this repository ignores, so it is made
  // a repository of its own (empty: dates come from the frontmatter, see dates.mjs).
  const init = spawnSync("git", ["init", "-q", out]);
  if (init.status !== 0) throw new Error(`git init failed in ${out}`);
  console.log(`Assembled ${out}`);
}
