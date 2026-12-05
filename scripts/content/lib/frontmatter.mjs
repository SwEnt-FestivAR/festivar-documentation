// Repairs frontmatter that Obsidian accepts but Quartz's YAML parser rejects.
//
// The case seen in the vault: a top-level key written twice, e.g. two
// `co-authored-by:` lines. Obsidian keeps going; Quartz stops the whole build with
// "duplicated mapping key". Repeated single-line keys are merged into one YAML list,
// in their original order, at the place of the first occurrence.

import { splitFrontmatter } from "./markdown.mjs";

/** A top-level `key: value` line (no indentation, value on the same line). */
const ENTRY = /^([A-Za-z0-9_-][^:]*):\s*(.*)$/;

/** Turns a raw YAML scalar into a list item that is valid YAML whatever it contains. */
function asListItem(raw) {
  const value = raw.trim();
  if (/^(["']).*\1$/.test(value)) return value;
  return JSON.stringify(value);
}

/**
 * Merges duplicated top-level keys of a note's frontmatter.
 *
 * @param {string} source note source
 * @returns {{ text: string, changed: boolean }}
 */
export function mergeDuplicateKeys(source) {
  const { frontmatter, body } = splitFrontmatter(source);
  if (!frontmatter) return { text: source, changed: false };

  const lines = frontmatter.split(/\r?\n/);
  const values = new Map();
  for (const line of lines) {
    const match = ENTRY.exec(line);
    if (!match || match[2] === "") continue;
    const key = match[1].trim();
    values.set(key, [...(values.get(key) ?? []), match[2]]);
  }

  const duplicated = [...values].filter(([, list]) => list.length > 1).map(([key]) => key);
  if (duplicated.length === 0) return { text: source, changed: false };

  const written = new Set();
  const merged = lines.flatMap((line) => {
    const match = ENTRY.exec(line);
    const key = match?.[1].trim();
    if (!key || !duplicated.includes(key)) return [line];
    if (written.has(key)) return [];
    written.add(key);
    return [`${key}: [${values.get(key).map(asListItem).join(", ")}]`];
  });

  return { text: `---\n${merged.join("\n")}\n---\n${body}`, changed: true };
}
