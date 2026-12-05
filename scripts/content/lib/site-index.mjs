// An index of the assembled content folder: every note by name and by path, with what
// a card needs to show it (title, summary, number of notes under a folder index).

import fs from "node:fs";
import path from "node:path";
import { listMarkdownFiles, listSubdirectories } from "./files.mjs";
import { readField } from "./frontmatter.mjs";
import { splitFrontmatter } from "./markdown.mjs";

/**
 * @typedef {object} Note
 * @property {string} name       file name without `.md`, as used in [[wikilinks]]
 * @property {string} relPath    path inside the content folder, "/" separated
 * @property {string} title      frontmatter title, else the folder name for an index, else `name`
 * @property {string} summary    frontmatter description, else the first paragraph
 * @property {number} [noteCount] for a folder index: the notes under the folder, itself excluded
 * @property {string} [noun]      what the folder holds, for the count on its card (frontmatter `noun`)
 *
 * @typedef {object} SiteIndex
 * @property {Map<string, Note>} byName  keyed by lowercased name; the first one wins, like Obsidian
 * @property {Map<string, Note>} byPath  keyed by lowercased path without `.md`
 * @property {string} root               absolute path of the content folder
 */

/** Reads the first prose paragraph of a note body, as one line. */
function firstParagraph(body) {
  const paragraph = [];
  for (const line of body.split(/\r?\n/)) {
    const text = line.trim();
    if (text === "" || /^(#|>|-|\*|\||```|<)/.test(text)) {
      if (paragraph.length) break;
      continue;
    }
    paragraph.push(text);
  }
  return paragraph.join(" ");
}

/** Whether a note is the index page of its folder ("x/index.md" or "X/X.md"). */
export function isFolderIndex(relPath) {
  const parts = relPath.replace(/\.md$/, "").split("/");
  const name = parts[parts.length - 1];
  return name === "index" || (parts.length > 1 && name === parts[parts.length - 2]);
}

function readNote(root, file) {
  const relPath = path.relative(root, file).split(path.sep).join("/");
  const parts = relPath.replace(/\.md$/, "").split("/");
  const name = parts[parts.length - 1];
  const source = fs.readFileSync(file, "utf8");
  const index = isFolderIndex(relPath);
  const folder = parts.length > 1 ? parts[parts.length - 2] : "";
  const note = {
    name,
    relPath,
    title: readField(source, "title") ?? (index && name === "index" ? folder || "Home" : name),
    summary: readField(source, "description") ?? firstParagraph(splitFrontmatter(source).body),
  };
  if (index) {
    const dir = path.dirname(file);
    note.noteCount = listMarkdownFiles(dir).length - 1;
    note.noun = readField(source, "noun");
  }
  return note;
}

/**
 * Indexes every Markdown file under `root`.
 *
 * @param {string} root absolute path of the content folder
 * @returns {SiteIndex}
 */
export function indexSite(root) {
  const byName = new Map();
  const byPath = new Map();
  for (const file of listMarkdownFiles(root)) {
    const note = readNote(root, file);
    byPath.set(note.relPath.replace(/\.md$/, "").toLowerCase(), note);
    if (!byName.has(note.name.toLowerCase())) byName.set(note.name.toLowerCase(), note);
  }
  return { byName, byPath, root };
}

/**
 * Resolves a wikilink target as Obsidian does: a path ("guides/index") is looked up
 * as is, a bare name by file name.
 *
 * @param {SiteIndex} site
 * @param {string} target
 * @returns {Note | undefined}
 */
export function resolveLink(site, target) {
  const key = target.trim().replace(/\.md$/, "").toLowerCase();
  return key.includes("/") ? site.byPath.get(key) : site.byName.get(key);
}

/**
 * The areas of a folder: its sub-folders, each with its index note when it has one.
 *
 * @param {SiteIndex} site
 * @param {string} folder content path of the folder, e.g. "notes"
 * @returns {{ name: string, hub?: Note }[]}
 */
export function listAreas(site, folder) {
  return listSubdirectories(path.join(site.root, folder)).map((name) => ({
    name,
    hub: site.byPath.get(`${folder}/${name}/${name}`.toLowerCase()) ?? site.byPath.get(`${folder}/${name}/index`.toLowerCase()),
  }));
}
