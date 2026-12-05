// Computes the URL Quartz gives to a note, so generated HTML links match Quartz's own.
//
// Mirrors slugifyFilePath() of @quartz-community/utils (Quartz v5.4.2):
//   - each path segment: whitespace -> "-", "&" -> "-and-", "%" -> "-percent",
//     "?", "#" and <>:"|* removed, lowercased;
//   - "folder/index.md", and a note named like its folder ("Events/Events.md"), are that
//     folder's index page.
// Update this file if the pinned Quartz version changes those rules.

import path from "node:path";

/**
 * @param {string} segment one folder or file name, without extension
 */
function slugifySegment(segment) {
  return segment
    .normalize("NFC")
    .replace(/\s/g, "-")
    .replace(/&/g, "-and-")
    .replace(/%/g, "-percent")
    .replace(/[?#<>:"|*]/g, "")
    .toLowerCase();
}

/**
 * Returns the site-relative URL of a note. Folder index pages end with "/".
 *
 * @param {string} notePath path inside the content folder, "/" separated,
 *   e.g. "notes/Map and AR/AR view.md"
 * @returns {string} e.g. "notes/map-and-ar/ar-view", "notes/map-and-ar/" or "" for the root index
 */
export function noteUrl(notePath) {
  const segments = notePath.replace(/\.md$/, "").split("/").map(slugifySegment);
  const last = segments.length - 1;
  const isIndex = segments[last] === "index" || (last >= 1 && segments[last] === segments[last - 1]);
  if (!isIndex) return segments.join("/");
  const folder = segments.slice(0, last).join("/");
  return folder ? `${folder}/` : "";
}

/**
 * Returns the link from one page to another, relative to the first page's URL, so it
 * works wherever the site is served (for example under /festivar-documentation/).
 *
 * @param {string} fromPath content path of the page holding the link
 * @param {string} toPath content path of the target note
 * @returns {string} e.g. "./events/" or "../guides/how-roles-work"
 */
export function relativeUrl(fromPath, toPath) {
  const from = noteUrl(fromPath);
  const fromDir = from.endsWith("/") || from === "" ? from : path.posix.dirname(from) + "/";
  const target = noteUrl(toPath);
  const relative = path.posix.relative(fromDir.replace(/\/$/, "") || ".", target.replace(/\/$/, "") || ".");
  const withSlash = target.endsWith("/") || target === "" ? `${relative}/`.replace(/^\/$/, "") : relative;
  if (withSlash === "") return "./";
  return withSlash.startsWith("..") ? withSlash : `./${withSlash}`;
}
