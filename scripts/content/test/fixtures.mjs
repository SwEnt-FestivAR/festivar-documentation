// Small content folders written to a temporary directory, shared by the tests.

import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Writes `files` (path → content) under a new temporary folder.
 *
 * @param {Record<string, string>} files paths are "/" separated, relative to the folder
 * @returns {string} absolute path of the folder
 */
export function writeTree(files) {
  const root = mkdtempSync(path.join(tmpdir(), "site-test-"));
  for (const [relPath, content] of Object.entries(files)) {
    const file = path.join(root, ...relPath.split("/"));
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return root;
}

/** A site shaped like the real one: a landing page, guides, and vault notes under notes/. */
export function sampleSite() {
  return writeTree({
    "index.md": "---\ntitle: Landing\n---\nWelcome.\n",
    "guides/index.md": "---\ntitle: How it works\nnoun: guide\n---\nGuides.\n",
    "guides/How roles work.md": '---\ndescription: "Six roles."\n---\nBody.\n',
    "notes/Home.md": "# FestivAR\n\nIntro.\n",
    "notes/Map and AR/Map and AR.md": "# Map and AR\n\nMaps and the AR view.\n",
    "notes/Map and AR/AR view.md": "The camera view.\n",
    "notes/Chat/Chat.md": "Messages between members.\n",
    "notes/Chat/Chat model.md": "The data.\n",
  });
}
