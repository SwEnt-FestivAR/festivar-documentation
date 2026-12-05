// Step 2: give every page its created and modified dates, read from the git history of
// the repository it was copied from (see lib/git-dates.mjs). A date already written in
// a page's frontmatter wins. Pages with no history (not committed yet) keep none and
// Quartz falls back to the file's own dates.

import fs from "node:fs";
import path from "node:path";
import { addMissingFields } from "../lib/frontmatter.mjs";
import { listMarkdownFiles } from "../lib/files.mjs";
import { readGitDates } from "../lib/git-dates.mjs";

/**
 * @param {string} dir folder of copied pages
 * @param {{ repo: string, folder: string }} source git repository and folder they were copied from
 * @param {(file: string) => boolean} [skip] pages to leave out
 */
export function addDates(dir, source, skip = () => false) {
  const dates = readGitDates(source.repo, source.folder);
  let dated = 0;
  for (const file of listMarkdownFiles(dir)) {
    if (skip(file)) continue;
    const entry = dates.get(path.relative(dir, file).split(path.sep).join("/"));
    if (!entry) continue;
    fs.writeFileSync(file, addMissingFields(fs.readFileSync(file, "utf8"), entry));
    dated += 1;
  }
  console.log(`Dated ${dated} pages from ${source.folder}`);
}
