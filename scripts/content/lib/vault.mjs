// An index of the vault: every note by name, and every top-level area (folder).

import fs from "node:fs";
import path from "node:path";
import { listMarkdownFiles, listSubdirectories } from "./files.mjs";
import { splitFrontmatter } from "./markdown.mjs";

/**
 * @typedef {object} Note
 * @property {string} name       file name without `.md`, as used in [[wikilinks]]
 * @property {string} relPath    path inside the vault, "/" separated
 * @property {string} [area]     top-level folder the note is in, if any
 *
 * @typedef {object} Area
 * @property {string} name       folder name, e.g. "Map and AR"
 * @property {string} [hubPath]  its hub note ("Map and AR/Map and AR.md"), when there is one
 * @property {number} noteCount  number of notes in the folder, the hub note excluded
 * @property {string} summary    first paragraph of the hub note, "" without one
 */

/**
 * Reads the first prose paragraph of a note body (after its title), as one line.
 * @param {string} source note source
 */
function firstParagraph(source) {
  const { body } = splitFrontmatter(source);
  const paragraph = [];
  for (const line of body.split(/\r?\n/)) {
    const text = line.trim();
    if (text === "") {
      if (paragraph.length) break;
      continue;
    }
    if (/^(#|>|-|\*|\||```)/.test(text)) {
      if (paragraph.length) break;
      continue;
    }
    paragraph.push(text);
  }
  return paragraph.join(" ");
}

/**
 * Builds the index of a vault.
 *
 * @param {string} vaultDir absolute path of the vault
 * @returns {{ notes: Map<string, Note>, areas: Area[] }} notes keyed by lowercased name
 */
export function indexVault(vaultDir) {
  const notes = new Map();
  for (const file of listMarkdownFiles(vaultDir)) {
    const relPath = path.relative(vaultDir, file).split(path.sep).join("/");
    const parts = relPath.split("/");
    const name = parts[parts.length - 1].replace(/\.md$/, "");
    const note = { name, relPath, area: parts.length > 1 ? parts[0] : undefined };
    // Obsidian's "shortest path" resolution: the first match wins when names repeat.
    if (!notes.has(name.toLowerCase())) notes.set(name.toLowerCase(), note);
  }

  const areas = listSubdirectories(vaultDir).map((name) => {
    const hubPath = `${name}/${name}.md`;
    const hubFile = path.join(vaultDir, name, `${name}.md`);
    const hasHub = fs.existsSync(hubFile);
    const inArea = listMarkdownFiles(path.join(vaultDir, name)).length;
    return {
      name,
      hubPath: hasHub ? hubPath : undefined,
      noteCount: hasHub ? inArea - 1 : inArea,
      summary: hasHub ? firstParagraph(fs.readFileSync(hubFile, "utf8")) : "",
    };
  });

  return { notes, areas };
}
