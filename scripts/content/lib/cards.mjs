// Renders the homepage cards as raw HTML, embedded in the generated index.md.
// Styles: quartz/styles/site/_cards.scss.
//
// Each card is written on a single line with no indentation: in Markdown, an indented
// line would become a code block and a blank line would end the HTML block.

import { escapeHtml, renderInline } from "./markdown.mjs";

/**
 * @typedef {object} Card
 * @property {string} title        card heading (plain text)
 * @property {string} url          URL of the target note, relative to the page (see slug.mjs)
 * @property {string} summary      one line of inline Markdown
 * @property {number} [noteCount]  notes in the area, shown in the footer
 * @property {string} [noun]       what is counted, "note" by default
 */

/** Longest summary shown, in characters; longer ones are cut at a word boundary. */
const MAX_SUMMARY = 180;

/**
 * Upper-cases the first letter: Home.md summaries follow a colon ("login, sign-up, ..."),
 * but on a card they start a sentence.
 * @param {string} text
 */
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** @param {string} text */
function shorten(text) {
  if (text.length <= MAX_SUMMARY) return text;
  const cut = text.slice(0, MAX_SUMMARY);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : MAX_SUMMARY).replace(/[,;:.]$/, "")}…`;
}

/**
 * @param {number} [count]
 * @param {string} [noun]
 */
function renderFooter(count, noun = "note") {
  const label = count === undefined ? "Open" : `${count} ${noun}${count === 1 ? "" : "s"}`;
  return `<span class="feature-card__meta">${label}<span class="feature-card__arrow" aria-hidden="true">→</span></span>`;
}

/**
 * Renders one card.
 *
 * @param {Card} card
 * @returns {string} one line of HTML
 */
export function renderCard(card) {
  return [
    `<a class="feature-card internal" href="${escapeHtml(card.url)}">`,
    `<span class="feature-card__title">${escapeHtml(card.title)}</span>`,
    card.summary ? `<span class="feature-card__summary">${renderInline(capitalize(shorten(card.summary)))}</span>` : "",
    renderFooter(card.noteCount, card.noun),
    "</a>",
  ].join("");
}

/** Grid styles a page can ask for (frontmatter `cards:`), mapped to a CSS modifier. */
const VARIANTS = { hub: "feature-grid--hub" };

/**
 * Renders a grid of cards as an HTML block, surrounded by blank lines.
 *
 * @param {Card[]} cards
 * @param {string} [variant] "hub" for the large cards of the landing page
 * @returns {string}
 */
export function renderGrid(cards, variant) {
  const classes = ["feature-grid", VARIANTS[variant]].filter(Boolean).join(" ");
  return ["", `<div class="${classes}">`, ...cards.map(renderCard), "</div>", ""].join("\n");
}
