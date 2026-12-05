// Small Markdown helpers: frontmatter splitting, HTML escaping and inline rendering.
// Only what the homepage generator needs; not a Markdown parser.

/**
 * Splits a note into its YAML frontmatter (without the `---` fences) and its body.
 *
 * @param {string} source note source
 * @returns {{ frontmatter: string, body: string }}
 */
export function splitFrontmatter(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) return { frontmatter: "", body: source };
  return { frontmatter: match[1], body: source.slice(match[0].length) };
}

/**
 * Escapes text for use inside HTML element content or a quoted attribute.
 * @param {string} text
 */
export function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders the inline Markdown found in note summaries as safe HTML:
 * `code`, **bold**, *italic*, and [[wikilinks]] / [[target|alias]] as plain text
 * (a card is already a link, and links cannot be nested).
 *
 * @param {string} text one line of Markdown
 * @returns {string} HTML
 */
export function renderInline(text) {
  return text
    .split("`")
    .map((part, i) => {
      if (i % 2 === 1) return `<code>${escapeHtml(part)}</code>`;
      return escapeHtml(part.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, alias) => alias ?? t))
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>");
    })
    .join("");
}
