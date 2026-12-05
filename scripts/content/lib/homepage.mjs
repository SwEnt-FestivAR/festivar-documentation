// Turns the vault's Home.md into the site's homepage (index.md), with cards.
//
// Home.md stays the single source of the homepage text. Each run of list items of the
// form `- [[Target]]: summary` becomes a grid of cards, in the same order and with the
// same summaries. Areas (top-level folders) that Home.md never links get their own grid
// at the end, so a new feature folder shows up on the homepage without editing Home.md.

import { renderGrid } from "./cards.mjs";
import { splitFrontmatter } from "./markdown.mjs";
import { noteUrl } from "./slug.mjs";

/** `- [[Target]]: summary`, `- [[Target|Alias]] - summary`, or a bare `- [[Target]]`. */
const LINK_ITEM = /^\s*[-*+]\s+\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]\s*(?:[:–—-]\s*(.*))?$/;

/**
 * @typedef {import("./vault.mjs").Note} Note
 * @typedef {import("./vault.mjs").Area} Area
 * @typedef {import("./cards.mjs").Card} Card
 */

/**
 * Builds the card for a link to `target`.
 *
 * @param {{ notes: Map<string, Note>, areas: Area[] }} vault
 * @returns {Card | undefined} undefined when the link does not resolve to a note
 */
function cardFor(vault, target, alias, summary) {
  const note = vault.notes.get(target.trim().toLowerCase());
  if (!note) return undefined;
  const area = vault.areas.find((a) => a.hubPath === note.relPath);
  return {
    title: alias?.trim() || note.name,
    url: noteUrl(note.relPath),
    summary: summary?.trim() || area?.summary || "",
    noteCount: area?.noteCount,
  };
}

/** @param {Area} area */
function cardForArea(area) {
  return {
    title: area.name,
    url: noteUrl(area.hubPath ?? `${area.name}/`),
    summary: area.summary,
    noteCount: area.noteCount,
  };
}

/**
 * Replaces each run of link items with a card grid. A run containing a link that
 * does not resolve is left as a plain list, so nothing is silently dropped.
 *
 * @returns {{ lines: string[], linked: Set<string> }} new body lines, and the linked note paths
 */
function replaceLinkLists(bodyLines, vault) {
  const lines = [];
  const linked = new Set();
  let run = [];

  const flush = () => {
    if (run.length === 0) return;
    const cards = run.map(({ match }) => cardFor(vault, match[1], match[2], match[3]));
    if (cards.every(Boolean)) {
      lines.push(renderGrid(cards));
      cards.forEach((card, i) => linked.add(vault.notes.get(run[i].match[1].trim().toLowerCase()).relPath));
    } else {
      lines.push(...run.map(({ line }) => line));
    }
    run = [];
  };

  for (const line of bodyLines) {
    const match = LINK_ITEM.exec(line);
    if (match) run.push({ line, match });
    else {
      flush();
      lines.push(line);
    }
  }
  flush();
  return { lines, linked };
}

/**
 * Generates the homepage.
 *
 * @param {string} homeSource contents of Home.md
 * @param {{ notes: Map<string, Note>, areas: Area[] }} vault
 * @returns {string} contents of index.md
 */
export function buildHomepage(homeSource, vault) {
  const { frontmatter, body } = splitFrontmatter(homeSource);
  const bodyLines = body.split(/\r?\n/);

  // The first "# Heading" becomes the page title; Quartz renders it above the content.
  const titleIndex = bodyLines.findIndex((line) => /^#\s+/.test(line));
  const title = titleIndex >= 0 ? bodyLines[titleIndex].replace(/^#\s+/, "").trim() : "Home";
  if (titleIndex >= 0) bodyLines.splice(titleIndex, 1);

  const { lines, linked } = replaceLinkLists(bodyLines, vault);

  const unlisted = vault.areas.filter((area) => !linked.has(area.hubPath));
  if (unlisted.length > 0) {
    lines.push("", "## More areas", renderGrid(unlisted.map(cardForArea)));
  }

  const meta = [`title: ${JSON.stringify(title)}`, frontmatter].filter(Boolean).join("\n");
  return `---\n${meta}\n---\n${lines.join("\n").trim()}\n`;
}
