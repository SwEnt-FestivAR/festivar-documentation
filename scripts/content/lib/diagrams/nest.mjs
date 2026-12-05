// "nest" diagrams: what contains what, drawn as boxes inside boxes.
//
//   ```nest
//   Event {Firestore: events}
//     Task :: stored by id
//       Voice note
//   ```
//
// A node with children is a box with its children laid out inside it; a node without
// children is a small chip. Styles: quartz/styles/site/_diagrams.scss.

import { escapeHtml, renderInline } from "../markdown.mjs";
import { parseTree } from "./tree.mjs";

/** @param {import("./tree.mjs").TreeNode} node */
function renderHead(node) {
  return [
    '<span class="dg-head">',
    `<span class="dg-label">${renderInline(node.label)}</span>`,
    node.badge ? `<span class="dg-badge">${escapeHtml(node.badge)}</span>` : "",
    node.note ? `<span class="dg-note">${renderInline(node.note)}</span>` : "",
    "</span>",
  ].join("");
}

/** @param {import("./tree.mjs").TreeNode} node */
function renderNode(node) {
  if (node.children.length === 0) return `<div class="dg-node dg-leaf">${renderHead(node)}</div>`;
  return [
    '<div class="dg-node">',
    renderHead(node),
    '<div class="dg-children">',
    ...node.children.map(renderNode),
    "</div>",
    "</div>",
  ].join("\n");
}

/**
 * @param {string} source content of the ```nest block
 * @returns {string} HTML, one block with no blank line
 */
export function renderNest(source) {
  return ['<div class="dg dg-nest">', ...parseTree(source).map(renderNode), "</div>"].join("\n");
}
