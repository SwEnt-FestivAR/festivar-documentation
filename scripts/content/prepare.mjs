// Prepares a vault checkout for Quartz. Edits the folder in place, so only run it on
// the throwaway clone made by scripts/steps/fetch-vault.sh.
//
//   node scripts/content/prepare.mjs <vault-dir>
//
// 1. Fixes every note: repairs frontmatter Quartz would reject (lib/frontmatter.mjs),
//    then removes active HTML (lib/sanitize.mjs).
// 2. Replaces Home.md with index.md, the homepage with feature cards (lib/homepage.mjs).

import fs from "node:fs";
import path from "node:path";
import { listMarkdownFiles } from "./lib/files.mjs";
import { mergeDuplicateKeys } from "./lib/frontmatter.mjs";
import { buildHomepage } from "./lib/homepage.mjs";
import { sanitizeMarkdown } from "./lib/sanitize.mjs";
import { indexVault } from "./lib/vault.mjs";

/** The vault's home note, turned into the site's index page. */
const HOME_NOTE = "Home.md";

/** Fixes applied to each note, in order. Each reports whether it changed the text. */
const NOTE_FIXES = [
  { title: "Duplicated frontmatter keys merged", apply: mergeDuplicateKeys },
  { title: "Active HTML removed", apply: sanitizeMarkdown },
];

function fixNotes(vaultDir) {
  let changed = 0;
  for (const file of listMarkdownFiles(vaultDir)) {
    const original = fs.readFileSync(file, "utf8");
    let text = original;
    for (const fix of NOTE_FIXES) {
      const result = fix.apply(text);
      if (!result.changed) continue;
      text = result.text;
      // GitHub Actions shows this as a warning annotation on the run.
      console.log(`::warning title=${fix.title}::${path.relative(vaultDir, file)}`);
    }
    if (text === original) continue;
    fs.writeFileSync(file, text);
    changed += 1;
  }
  console.log(`Notes fixed: ${changed}`);
}

function writeHomepage(vaultDir) {
  const homeFile = path.join(vaultDir, HOME_NOTE);
  if (!fs.existsSync(homeFile)) {
    throw new Error(`${HOME_NOTE} not found in ${vaultDir}`);
  }
  const vault = indexVault(vaultDir);
  const index = buildHomepage(fs.readFileSync(homeFile, "utf8"), vault);
  fs.writeFileSync(path.join(vaultDir, "index.md"), index);
  fs.rmSync(homeFile);
  console.log(`Homepage written: ${vault.areas.length} areas`);
}

const vaultDir = process.argv[2];
if (!vaultDir || !fs.existsSync(vaultDir)) {
  console.error("usage: node scripts/content/prepare.mjs <vault-dir>");
  process.exit(1);
}
fixNotes(path.resolve(vaultDir));
writeHomepage(path.resolve(vaultDir));
