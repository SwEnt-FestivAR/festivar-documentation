// Step 5: render this repository's own pages (landing page, guides).
//
// - Diagram blocks (```nest, ```flow) become HTML drawings (lib/diagrams/).
// - A page with `cards: true` (or `cards: hub`) in its frontmatter gets its link lists
//   turned into card grids (lib/link-cards.mjs).
//
// The vault notes are not touched: a diagram block there stays a code block.

import fs from "node:fs";
import path from "node:path";
import { renderDiagrams } from "../lib/diagrams/index.mjs";
import { listMarkdownFiles } from "../lib/files.mjs";
import { readField } from "../lib/frontmatter.mjs";
import { replaceLinkLists } from "../lib/link-cards.mjs";
import { splitFrontmatter } from "../lib/markdown.mjs";
import { indexSite } from "../lib/site-index.mjs";

function withCards(source, site, pagePath) {
  const mode = readField(source, "cards");
  if (!mode || mode === "false") return source;
  const { frontmatter, body } = splitFrontmatter(source);
  const variant = mode === "true" ? undefined : mode;
  const { lines } = replaceLinkLists(body.split(/\r?\n/), site, pagePath, variant);
  return `---\n${frontmatter}\n---\n${lines.join("\n")}`;
}

/**
 * @param {string} contentDir the assembled content folder
 * @param {string} notesFolder folder of the vault copy, left alone
 */
export function renderSitePages(contentDir, notesFolder) {
  const site = indexSite(contentDir);
  const notesDir = path.join(contentDir, notesFolder) + path.sep;
  let diagrams = 0;
  for (const file of listMarkdownFiles(contentDir)) {
    if (file.startsWith(notesDir)) continue;
    const pagePath = path.relative(contentDir, file).split(path.sep).join("/");
    const drawn = renderDiagrams(fs.readFileSync(file, "utf8"));
    diagrams += drawn.count;
    fs.writeFileSync(file, withCards(drawn.text, site, pagePath));
  }
  console.log(`Site pages rendered: ${diagrams} diagrams`);
}
