// Reads when each file of a folder was created and last changed, from git history.
//
// Quartz dates pages from git, but only for files inside the git repository it builds
// from. The site is assembled from copies (the vault and this repository's own pages),
// so the dates are read here and written into each page's frontmatter instead.

import { spawnSync } from "node:child_process";

/**
 * @param {string} repoDir a git working tree
 * @param {string} folder path inside it, "/" separated
 * @returns {Map<string, { created: string, modified: string }>} keyed by path relative to `folder`
 */
export function readGitDates(repoDir, folder) {
  const result = spawnSync(
    "git",
    ["-C", repoDir, "-c", "core.quotePath=false", "log", "--format=%x00%cI", "--name-only", "--", folder],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  const dates = new Map();
  if (result.status !== 0) return dates;

  const prefix = folder.replace(/\/?$/, "/");
  // Newest commit first: the first date seen is the last change, the last one the creation.
  for (const chunk of result.stdout.split("\0").slice(1)) {
    const [date, ...files] = chunk.split("\n").map((line) => line.trim()).filter(Boolean);
    for (const file of files) {
      if (!file.startsWith(prefix)) continue;
      const rel = file.slice(prefix.length);
      const entry = dates.get(rel);
      if (entry) entry.created = date;
      else dates.set(rel, { created: date, modified: date });
    }
  }
  return dates;
}
