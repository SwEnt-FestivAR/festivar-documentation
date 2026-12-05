// Turns lists of links into grids of cards.
//
// A run of list items of the form `- [[Target]]: summary` (also `[[Target|Label]]`,
// a dash instead of the colon, or no summary) becomes one grid. The card takes its
// title from the label or the target note, its summary from the item or the note, and
// shows the number of notes when the target is a folder index.

import { renderGrid } from "./cards.mjs";
import { isFolderIndex, resolveLink } from "./site-index.mjs";
import { relativeUrl } from "./slug.mjs";

/** `- [[Target]]: summary`, `- [[Target|Label]] - summary`, or a bare `- [[Target]]`. */
const LINK_ITEM = /^\s*[-*+]\s+\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]\s*(?:[:–—-]\s*(.*))?$/;

/**
 * @typedef {import("./site-index.mjs").SiteIndex} SiteIndex
 * @typedef {import("./site-index.mjs").Note} Note
 * @typedef {import("./cards.mjs").Card} Card
 */

/**
 * Builds the card for one note, as linked from the page at `pagePath`.
 *
 * @param {Note} note
 * @param {string} pagePath content path of the page that shows the card
 * @param {{ label?: string, summary?: string }} [item] what the list item says
 * @returns {Card}
 */
export function cardFor(note, pagePath, item = {}) {
  return {
    title: item.label?.trim() || note.title,
    url: relativeUrl(pagePath, note.relPath),
    summary: item.summary?.trim() || note.summary,
    noteCount: isFolderIndex(note.relPath) ? note.noteCount : undefined,
    noun: note.noun,
  };
}

/**
 * Replaces each run of link items with a card grid. A run with a link that does not
 * resolve is left as a plain list, so nothing is silently dropped.
 *
 * @param {string[]} lines body lines of the page
 * @param {SiteIndex} site
 * @param {string} pagePath content path of the page
 * @param {string} [variant] grid style, see cards.mjs
 * @returns {{ lines: string[], linked: Set<string> }} new lines, and the content paths linked
 */
export function replaceLinkLists(lines, site, pagePath, variant) {
  const out = [];
  const linked = new Set();
  let run = [];

  const flush = () => {
    if (run.length === 0) return;
    const notes = run.map(({ match }) => resolveLink(site, match[1]));
    if (notes.every(Boolean)) {
      const cards = notes.map((note, i) => cardFor(note, pagePath, { label: run[i].match[2], summary: run[i].match[3] }));
      out.push(renderGrid(cards, variant));
      notes.forEach((note) => linked.add(note.relPath));
    } else {
      out.push(...run.map(({ line }) => line));
    }
    run = [];
  };

  for (const line of lines) {
    const match = LINK_ITEM.exec(line);
    if (match) run.push({ line, match });
    else {
      flush();
      out.push(line);
    }
  }
  flush();
  return { lines: out, linked };
}
