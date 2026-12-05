// Step 3: fix the vault notes before Quartz reads them.
//
// - Duplicated frontmatter keys are merged (Quartz rejects them; lib/frontmatter.mjs).
// - Active HTML is neutralized (Quartz renders raw HTML unsanitized; lib/sanitize.mjs).
// - A first "# Title" equal to the file name is removed (Quartz prints the title
//   already; lib/title.mjs).
//
// Only the vault is processed: the pages of this repository are reviewed in pull requests.

import fs from "node:fs";
import path from "node:path";
import { listMarkdownFiles } from "../lib/files.mjs";
import { mergeDuplicateKeys } from "../lib/frontmatter.mjs";
import { sanitizeMarkdown } from "../lib/sanitize.mjs";
import { dropRepeatedTitle } from "../lib/title.mjs";

/** Fixes applied to each note, in order. `warn` ones are reported on the workflow run. */
const FIXES = [
  { title: "Duplicated frontmatter keys merged", warn: true, apply: (text) => mergeDuplicateKeys(text) },
  { title: "Active HTML removed", warn: true, apply: (text) => sanitizeMarkdown(text) },
  { title: "Repeated title removed", warn: false, apply: (text, name) => dropRepeatedTitle(text, name) },
];

/** @param {string} notesDir the vault copy */
export function fixNotes(notesDir) {
  const counts = new Map(FIXES.map((fix) => [fix.title, 0]));
  for (const file of listMarkdownFiles(notesDir)) {
    const name = path.basename(file, ".md");
    const original = fs.readFileSync(file, "utf8");
    let text = original;
    for (const fix of FIXES) {
      const result = fix.apply(text, name);
      if (!result.changed) continue;
      text = result.text;
      counts.set(fix.title, counts.get(fix.title) + 1);
      // GitHub Actions shows this as a warning annotation on the run.
      if (fix.warn) console.log(`::warning title=${fix.title}::${path.relative(notesDir, file)}`);
    }
    if (text !== original) fs.writeFileSync(file, text);
  }
  console.log(`Fixed notes: ${[...counts].map(([title, n]) => `${title.toLowerCase()} ${n}`).join(", ")}`);
}
