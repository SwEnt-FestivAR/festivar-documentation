// Removes the "# Title" line that starts most vault notes.
//
// Quartz already prints the page title (from the file name) above the content, so a note
// beginning with the same heading showed its title twice. Only a first heading equal to
// the file name is removed; any other heading is content and stays.

import { splitFrontmatter } from "./markdown.mjs";

/**
 * @param {string} source note source
 * @param {string} name file name without `.md`
 * @returns {{ text: string, changed: boolean }}
 */
export function dropRepeatedTitle(source, name) {
  const { frontmatter, body } = splitFrontmatter(source);
  const match = /^\s*#\s+(.+?)\s*#*\s*(?:\r?\n|$)/.exec(body);
  if (!match || match[1].trim().toLowerCase() !== name.trim().toLowerCase()) {
    return { text: source, changed: false };
  }
  const rest = body.slice(match[0].length).replace(/^\s*\n/, "");
  const head = frontmatter ? `---\n${frontmatter}\n---\n` : "";
  return { text: head + rest, changed: true };
}
