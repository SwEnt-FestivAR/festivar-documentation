// Computes the URL Quartz gives to a note, so generated HTML links match Quartz's own.
//
// Mirrors slugifyFilePath() of @quartz-community/utils (Quartz v5.4.2):
//   - each path segment: whitespace -> "-", "&" -> "-and-", "%" -> "-percent",
//     "?", "#" and <>:"|* removed, lowercased;
//   - a note named like its folder ("Events/Events.md") is that folder's index page.
// Update this file if the pinned Quartz version changes those rules.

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
 * Returns the site-relative URL of a note.
 *
 * @param {string} notePath path inside the vault, with "/" separators, e.g. "Map and AR/AR view.md"
 * @returns {string} e.g. "map-and-ar/ar-view", or "map-and-ar/" for a folder note
 */
export function noteUrl(notePath) {
  const segments = notePath.replace(/\.md$/, "").split("/").map(slugifySegment);
  const last = segments.length - 1;
  if (last >= 1 && segments[last] === segments[last - 1]) {
    return `${segments.slice(0, last).join("/")}/`;
  }
  return segments.join("/");
}
