// Builds the content folder that Quartz turns into the site. Each step is its own module
// in ./steps/; this file only runs them in order.
//
//   node scripts/content/prepare.mjs --site content --vault-repo .build/vault \
//     --vault-folder festivar-obsidian --repo . --out .build/content
//
//   --site          this repository's own pages (landing page, guides)
//   --vault-repo    the clone of the FestivAR repository
//   --vault-folder  the vault inside that clone
//   --repo          this repository, for the dates of its pages
//   --out           folder to (re)create; deleted first

import path from "node:path";
import { parseArgs } from "node:util";
import { assemble } from "./steps/assemble.mjs";
import { addDates } from "./steps/dates.mjs";
import { fixNotes } from "./steps/fix-notes.mjs";
import { writeNotesHome } from "./steps/notes-home.mjs";
import { renderSitePages } from "./steps/site-pages.mjs";

/** Where the vault goes in the site, and how its index page is made. */
const NOTES = { folder: "notes", homeNote: "Home.md", title: "Feature notes" };

const { values: args } = parseArgs({
  options: {
    site: { type: "string" },
    "vault-repo": { type: "string" },
    "vault-folder": { type: "string" },
    repo: { type: "string" },
    out: { type: "string" },
  },
});
for (const name of ["site", "vault-repo", "vault-folder", "repo", "out"]) {
  if (!args[name]) throw new Error(`missing --${name} (see the header of prepare.mjs)`);
}

const out = path.resolve(args.out);
const notesDir = path.join(out, NOTES.folder);
const siteFolder = path.relative(path.resolve(args.repo), path.resolve(args.site)).split(path.sep).join("/");

assemble({
  out,
  site: path.resolve(args.site),
  vault: path.resolve(args["vault-repo"], args["vault-folder"]),
  notesFolder: NOTES.folder,
});
addDates(notesDir, { repo: path.resolve(args["vault-repo"]), folder: args["vault-folder"] });
addDates(out, { repo: path.resolve(args.repo), folder: siteFolder }, (file) => file.startsWith(notesDir + path.sep));
fixNotes(notesDir);
writeNotesHome(out, NOTES);
renderSitePages(out, NOTES.folder);
