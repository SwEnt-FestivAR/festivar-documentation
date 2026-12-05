// File system helpers for walking the vault.

import fs from "node:fs";
import path from "node:path";

/**
 * Lists every Markdown file under `dir`, recursively.
 * Hidden entries (`.obsidian`, `.trash`, ...) are skipped, as Quartz ignores them too.
 *
 * @param {string} dir absolute directory to walk
 * @returns {string[]} absolute paths of the `.md` files, sorted
 */
export function listMarkdownFiles(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) found.push(full);
  }
  return found.sort();
}

/**
 * Lists the visible sub-directories of `dir` (one level, sorted by name).
 *
 * @param {string} dir absolute directory
 * @returns {string[]} directory names
 */
export function listSubdirectories(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}
