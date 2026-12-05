// "flow" diagrams: steps joined by arrows, one chain per line.
//
//   ```flow
//   Hold the button -> Recording -[release]-> Waiting for confirmation :: nothing is uploaded yet
//   ```
//
// `A -> B` is a plain arrow, `A -[label]-> B` an arrow with a label. `:: note` after the
// chain adds a line of explanation under it. A step may hold inline Markdown (`code`).
// Styles: quartz/styles/site/_diagrams.scss.

import { escapeHtml, renderInline } from "../markdown.mjs";

const ARROW = /\s+-(?:\[([^\]]*)\]-)?>\s+/;

/**
 * Splits a chain into steps and arrow labels: [step, label, step, label, step, ...].
 * @param {string} chain
 */
function splitChain(chain) {
  const parts = [];
  let rest = chain;
  let match;
  while ((match = ARROW.exec(rest))) {
    parts.push(rest.slice(0, match.index).trim(), match[1]?.trim() ?? "");
    rest = rest.slice(match.index + match[0].length);
  }
  parts.push(rest.trim());
  return parts;
}

/** @param {string} line one chain, with an optional ":: note" */
function renderRow(line) {
  const [chain, ...noteParts] = line.split(" :: ");
  const note = noteParts.join(" :: ").trim();
  const items = splitChain(chain).map((part, i) =>
    i % 2 === 0
      ? `<span class="dg-step">${renderInline(part)}</span>`
      : `<span class="dg-arrow">${part ? `<span class="dg-arrow-label">${escapeHtml(part)}</span>` : ""}</span>`,
  );
  return [
    '<div class="dg-row">',
    `<div class="dg-chain">${items.join("")}</div>`,
    note ? `<div class="dg-row-note">${renderInline(note)}</div>` : "",
    "</div>",
  ].join("");
}

/**
 * @param {string} source content of the ```flow block
 * @returns {string} HTML, one block with no blank line
 */
export function renderFlow(source) {
  const rows = source.split(/\r?\n/).filter((line) => line.trim() !== "");
  return ['<div class="dg dg-flow">', ...rows.map((line) => renderRow(line.trim())), "</div>"].join("\n");
}
