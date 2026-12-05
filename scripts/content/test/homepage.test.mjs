// Tests for lib/homepage.mjs, lib/link-cards.mjs and lib/cards.mjs.
// Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { renderCard } from "../lib/cards.mjs";
import { buildNotesHome } from "../lib/homepage.mjs";
import { replaceLinkLists } from "../lib/link-cards.mjs";
import { indexSite } from "../lib/site-index.mjs";
import { sampleSite } from "./fixtures.mjs";

const site = indexSite(sampleSite());
const options = { folder: "notes", title: "Feature notes" };

test("turns link lists into card grids and the heading into the title", () => {
  const home = "---\ntags: [x]\n---\n# FestivAR\n\nIntro.\n\n## Features\n\n- [[Map and AR]]: maps, `AR`.\n";
  const page = buildNotesHome(home, site, options);
  assert.match(page, /^---\ntitle: "Feature notes"\ntags: \[x\]\n---\n/);
  assert.doesNotMatch(page, /^# FestivAR/m);
  // The notes home is notes/index.md, so links are relative to notes/.
  assert.match(page, /<a class="feature-card internal" href="\.\/map-and-ar\/">/);
  assert.match(page, /Maps, <code>AR<\/code>\./);
  assert.match(page, />1 note</);
});

test("adds areas Home.md does not link under More areas", () => {
  const page = buildNotesHome("# Home\n\n- [[Map and AR]]: maps\n", site, options);
  assert.match(page, /## More areas[\s\S]*href="\.\/chat\/"/);
});

test("keeps a list as written when one of its links does not resolve", () => {
  const page = buildNotesHome("# Home\n\n- [[Map and AR]]: maps\n- [[Missing]]: gone\n", site, options);
  assert.match(page, /^- \[\[Missing\]\]: gone$/m);
});

test("links from the landing page use paths, labels and the folder's noun", () => {
  const lines = ["- [[guides/index|How it works]]: big picture", "- [[notes/Chat/Chat|Chat]]"];
  const { lines: out, linked } = replaceLinkLists(lines, site, "index.md", "hub");
  const html = out.join("\n");
  assert.match(html, /class="feature-grid feature-grid--hub"/);
  assert.match(html, /href="\.\/guides\/"[\s\S]*>How it works<[\s\S]*>1 guide</);
  assert.match(html, /href="\.\/notes\/chat\/"[\s\S]*Messages between members\./);
  assert.ok(linked.has("guides/index.md"));
});

test("renderCard escapes the title and shortens long summaries", () => {
  const html = renderCard({ title: "<A>", url: "./a", summary: "word ".repeat(60) });
  assert.match(html, />&lt;A&gt;</);
  assert.match(html, /…<\/span>/);
  assert.match(html, />Open</);
});
