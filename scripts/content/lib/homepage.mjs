// Turns the vault's Home.md into the index page of the notes section, with cards.
//
// Home.md stays the single source of that page's text. Each run of `- [[Target]]: summary`
// items becomes a grid of cards (see link-cards.mjs). Areas (folders of the vault) that
// Home.md never links get their own grid at the end, so a new feature folder shows up
// without editing Home.md.

import { cardFor, replaceLinkLists } from "./link-cards.mjs";
import { renderGrid } from "./cards.mjs";
import { splitFrontmatter } from "./markdown.mjs";
import { listAreas } from "./site-index.mjs";

/**
 * @param {string} homeSource contents of Home.md
 * @param {import("./site-index.mjs").SiteIndex} site index of the assembled content
 * @param {{ folder: string, title: string }} options the notes folder ("notes") and the page title
 * @returns {string} contents of `<folder>/index.md`
 */
export function buildNotesHome(homeSource, site, { folder, title }) {
  const pagePath = `${folder}/index.md`;
  const { frontmatter, body } = splitFrontmatter(homeSource);

  // The vault's own "# Title" is replaced by the section title.
  const bodyLines = body.split(/\r?\n/);
  const heading = bodyLines.findIndex((line) => /^#\s+/.test(line));
  if (heading >= 0) bodyLines.splice(heading, 1);

  const { lines, linked } = replaceLinkLists(bodyLines, site, pagePath);

  const unlisted = listAreas(site, folder).filter((area) => area.hub && !linked.has(area.hub.relPath));
  if (unlisted.length > 0) {
    lines.push("", "## More areas", renderGrid(unlisted.map((area) => cardFor(area.hub, pagePath))));
  }

  const meta = [`title: ${JSON.stringify(title)}`, frontmatter].filter(Boolean).join("\n");
  return `---\n${meta}\n---\n${lines.join("\n").trim()}\n`;
}
