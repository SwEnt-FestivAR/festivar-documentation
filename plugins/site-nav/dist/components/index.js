// The SiteNav component: a row of tabs in the top bar, one per part of the site, the
// current part highlighted.
//
// Quartz components are Preact components. This folder has no build step and no
// node_modules of its own, so Preact's JSX runtime is taken from the Quartz checkout the
// build runs in (the working directory): the same copy Quartz renders with.

import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"

const quartzRequire = createRequire(path.join(process.cwd(), "package.json"))
const preactDir = path.dirname(quartzRequire.resolve("preact/package.json"))
const { exports: preactExports } = JSON.parse(fs.readFileSync(path.join(preactDir, "package.json"), "utf8"))
const { jsx } = await import(pathToFileURL(path.join(preactDir, preactExports["./jsx-runtime"].import)).href)

const styles = fs.readFileSync(new URL("./nav.css", import.meta.url), "utf8")

/**
 * The tabs shown when the config gives none. `path` is where the tab leads, from the site
 * root: "" for the landing page, "folder/" for a folder, "page" for a single page.
 */
const DEFAULT_TABS = [
  { label: "Home", path: "" },
  { label: "How it works", path: "guides/" },
  { label: "Feature notes", path: "notes/" },
  { label: "Dependencies", path: "dependencies" },
]

/** "../.." for "guides/how-roles-work": the way from a page back to the site root. */
function pathToRoot(slug) {
  const depth = slug.split("/").filter(Boolean).length - 1
  return depth > 0 ? Array(depth).fill("..").join("/") : "."
}

/** Whether the page `slug` belongs to the tab: the landing page, a page of its folder, or its page. */
function isCurrent(slug, tabPath) {
  if (tabPath === "") return slug === "index"
  if (tabPath.endsWith("/")) return slug.startsWith(tabPath)
  return slug === tabPath
}

export function SiteNav(options = {}) {
  const tabs = options.tabs ?? DEFAULT_TABS

  const Component = ({ fileData, displayClass }) => {
    const slug = fileData.slug ?? ""
    const root = pathToRoot(slug)
    const links = tabs.map(({ label, path: tabPath }) => {
      const current = isCurrent(slug, tabPath)
      return jsx("a", {
        href: `${root}/${tabPath}`,
        class: current ? "site-nav__tab site-nav__tab--current" : "site-nav__tab",
        "aria-current": current ? "page" : undefined,
        children: label,
      })
    })
    const classes = ["site-nav", displayClass].filter(Boolean).join(" ")
    return jsx("nav", { class: classes, "aria-label": "Site sections", children: links })
  }

  Component.css = styles
  return Component
}
