// Step 4: turn the vault's Home.md into the index page of the notes section
// (lib/homepage.mjs). Home.md itself is removed so it does not appear twice.

import fs from "node:fs";
import path from "node:path";
import { buildNotesHome } from "../lib/homepage.mjs";
import { indexSite } from "../lib/site-index.mjs";

/**
 * @param {string} contentDir the assembled content folder
 * @param {{ folder: string, homeNote: string, title: string }} options
 */
export function writeNotesHome(contentDir, { folder, homeNote, title }) {
  const homeFile = path.join(contentDir, folder, homeNote);
  if (!fs.existsSync(homeFile)) throw new Error(`${homeNote} not found in the vault`);
  const source = fs.readFileSync(homeFile, "utf8");
  fs.rmSync(homeFile);
  const page = buildNotesHome(source, indexSite(contentDir), { folder, title });
  fs.writeFileSync(path.join(contentDir, folder, "index.md"), page);
  console.log(`Notes home written from ${homeNote}`);
}
