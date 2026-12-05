// Replaces diagram code blocks in a Markdown page with their HTML drawing.
//
// Supported block languages: `nest` (see nest.mjs) and `flow` (see flow.mjs). Diagrams are
// drawn with HTML and CSS only, at build time: no script, nothing loaded from a CDN, and
// they follow the light/dark theme.

import { renderFlow } from "./flow.mjs";
import { renderNest } from "./nest.mjs";

const RENDERERS = { nest: renderNest, flow: renderFlow };

const BLOCK = /^```(nest|flow)[^\S\r\n]*\r?\n([\s\S]*?)^```[^\S\r\n]*$/gm;

/**
 * @param {string} markdown page source
 * @returns {{ text: string, count: number }} the new source and how many diagrams were drawn
 */
export function renderDiagrams(markdown) {
  let count = 0;
  const text = markdown.replace(BLOCK, (_, kind, body) => {
    count += 1;
    // Blank lines around the HTML keep it a separate block for the Markdown parser.
    return `\n${RENDERERS[kind](body)}\n`;
  });
  return { text, count };
}
