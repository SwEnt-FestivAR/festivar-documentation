// The ThemeTransition component.
//
// It renders nothing. Quartz collects the `css` and `afterDOMLoaded` resources of every
// component in the layout, so this is how the site ships its own script without
// changing Quartz or the darkmode plugin. The script and styles are plain files next to
// this one, read once when Quartz loads the plugin (this folder is shipped as is, there
// is no build step).

import fs from "node:fs"

const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8")

const script = read("./transition.inline.js")
const styles = read("./transition.css")

export function ThemeTransition() {
  const Component = () => null
  Component.afterDOMLoaded = script
  Component.css = styles
  return Component
}
