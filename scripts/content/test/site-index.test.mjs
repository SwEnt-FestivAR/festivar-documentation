// Tests for lib/site-index.mjs and lib/slug.mjs.
// Run with: npm test

import assert from "node:assert/strict";
import { test } from "node:test";
import { indexSite, isFolderIndex, listAreas, resolveLink } from "../lib/site-index.mjs";
import { noteUrl, relativeUrl } from "../lib/slug.mjs";
import { sampleSite } from "./fixtures.mjs";

const site = indexSite(sampleSite());

test("noteUrl follows Quartz's slug rules", () => {
  assert.equal(noteUrl("Map and AR/Map and AR.md"), "map-and-ar/");
  assert.equal(noteUrl("Map and AR/AR view.md"), "map-and-ar/ar-view");
  assert.equal(noteUrl("Q&A/What? #1.md"), "q-and-a/what-1");
  assert.equal(noteUrl("guides/index.md"), "guides/");
  assert.equal(noteUrl("index.md"), "");
});

test("relativeUrl links one page to another", () => {
  assert.equal(relativeUrl("index.md", "guides/index.md"), "./guides/");
  assert.equal(relativeUrl("notes/index.md", "notes/Chat/Chat.md"), "./chat/");
  assert.equal(relativeUrl("guides/How roles work.md", "index.md"), "../");
});

test("indexes titles, summaries and folder counts", () => {
  const guides = resolveLink(site, "guides/index");
  assert.equal(guides.title, "How it works");
  assert.equal(guides.noteCount, 1);
  assert.equal(guides.noun, "guide");
  assert.equal(resolveLink(site, "How roles work").summary, "Six roles.");
  // The first paragraph is the summary when there is no description; headings are skipped.
  assert.equal(resolveLink(site, "Map and AR").summary, "Maps and the AR view.");
});

test("resolves names case-insensitively and paths as paths", () => {
  assert.equal(resolveLink(site, "chat model")?.relPath, "notes/Chat/Chat model.md");
  assert.equal(resolveLink(site, "notes/Chat/Chat.md")?.name, "Chat");
  assert.equal(resolveLink(site, "Nowhere"), undefined);
});

test("finds folder indexes and areas", () => {
  assert.ok(isFolderIndex("notes/Chat/Chat.md"));
  assert.ok(isFolderIndex("guides/index.md"));
  assert.ok(!isFolderIndex("notes/Chat/Chat model.md"));
  const areas = listAreas(site, "notes").map((area) => [area.name, area.hub?.name]);
  assert.deepEqual(areas.sort(), [
    ["Chat", "Chat"],
    ["Map and AR", "Map and AR"],
  ]);
});
