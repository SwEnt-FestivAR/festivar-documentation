// Tests for lib/homepage.mjs, lib/cards.mjs and lib/slug.mjs.
// Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHomepage } from "../lib/homepage.mjs";
import { noteUrl } from "../lib/slug.mjs";

/** A small vault index, shaped like the one lib/vault.mjs builds. */
function fakeVault() {
  const note = (name, relPath) => [name.toLowerCase(), { name, relPath }];
  return {
    notes: new Map([
      note("Map and AR", "Map and AR/Map and AR.md"),
      note("AR view", "Map and AR/AR view.md"),
      note("Chat", "Chat/Chat.md"),
    ]),
    areas: [
      { name: "Chat", hubPath: "Chat/Chat.md", noteCount: 5, summary: "Messages." },
      { name: "Map and AR", hubPath: "Map and AR/Map and AR.md", noteCount: 6, summary: "Maps." },
    ],
  };
}

test("noteUrl follows Quartz's slug rules", () => {
  assert.equal(noteUrl("Map and AR/Map and AR.md"), "map-and-ar/");
  assert.equal(noteUrl("Map and AR/AR view.md"), "map-and-ar/ar-view");
  assert.equal(noteUrl("Q&A/What? #1.md"), "q-and-a/what-1");
});

test("turns link lists into card grids and the heading into the title", () => {
  const home = "---\ntags: [x]\n---\n# FestivAR\n\nIntro.\n\n## Features\n\n- [[Map and AR]]: maps, `AR`.\n";
  const page = buildHomepage(home, fakeVault());
  assert.match(page, /^---\ntitle: "FestivAR"\ntags: \[x\]\n---\n/);
  assert.doesNotMatch(page, /^# FestivAR/m);
  assert.match(page, /<a class="feature-card internal" href="\.\/map-and-ar\/">/);
  assert.match(page, /Maps, <code>AR<\/code>\./);
  assert.match(page, />6 notes</);
});

test("adds areas Home.md does not link under More areas", () => {
  const page = buildHomepage("# Home\n\n- [[Map and AR]]: maps\n", fakeVault());
  assert.match(page, /## More areas[\s\S]*href="\.\/chat\/"/);
});

test("keeps a list as written when one of its links does not resolve", () => {
  const page = buildHomepage("# Home\n\n- [[Map and AR]]: maps\n- [[Missing]]: gone\n", fakeVault());
  assert.match(page, /^- \[\[Missing\]\]: gone$/m);
});
