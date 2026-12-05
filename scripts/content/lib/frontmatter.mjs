// Frontmatter helpers: read and add simple top-level fields, and repair frontmatter
// that Obsidian accepts but Quartz's YAML parser rejects.
//
// Only single-line `key: value` entries are handled; that is all the vault and the
// guides use. Anything more complex is left exactly as written.

import { splitFrontmatter } from "./markdown.mjs";

/** A top-level `key: value` line (no indentation, value on the same line). */
const ENTRY = /^([A-Za-z0-9_-][^:]*):\s*(.*)$/;

/** Rebuilds a note from its frontmatter lines and body. */
function join(lines, body) {
  return `---\n${lines.join("\n")}\n---\n${body}`;
}

/**
 * Returns the raw value of a top-level field, without surrounding quotes.
 *
 * @param {string} source note source
 * @param {string} key
 * @returns {string | undefined}
 */
export function readField(source, key) {
  const { frontmatter } = splitFrontmatter(source);
  for (const line of frontmatter.split(/\r?\n/)) {
    const match = ENTRY.exec(line);
    if (match && match[1].trim() === key) return match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return undefined;
}

/**
 * Adds fields that the note does not have yet; existing values are kept.
 * Values are written as JSON strings, which are valid YAML.
 *
 * @param {string} source note source
 * @param {Record<string, string>} fields
 * @returns {string}
 */
export function addMissingFields(source, fields) {
  const { frontmatter, body } = splitFrontmatter(source);
  const lines = frontmatter ? frontmatter.split(/\r?\n/) : [];
  for (const [key, value] of Object.entries(fields)) {
    if (readField(source, key) === undefined) lines.push(`${key}: ${JSON.stringify(value)}`);
  }
  return lines.length ? join(lines, body) : source;
}

/** Turns a raw YAML scalar into a list item that is valid YAML whatever it contains. */
function asListItem(raw) {
  const value = raw.trim();
  if (/^(["']).*\1$/.test(value)) return value;
  return JSON.stringify(value);
}

/**
 * Merges duplicated top-level keys of a note's frontmatter.
 *
 * The case seen in the vault: a key written twice, e.g. two `co-authored-by:` lines.
 * Obsidian keeps going; Quartz stops the whole build with "duplicated mapping key".
 * Repeated single-line keys become one YAML list, in their original order, at the
 * place of the first occurrence.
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
    const key = ENTRY.exec(line)?.[1].trim();
    if (!key || !duplicated.includes(key)) return [line];
    if (written.has(key)) return [];
    written.add(key);
    return [`${key}: [${values.get(key).map(asListItem).join(", ")}]`];
  });

  return { text: join(merged, body), changed: true };
}
