// Removes active HTML from notes before Quartz renders them.
//
// Quartz copies raw HTML written in Markdown straight into the page, unsanitized.
// The vault is written by the FestivAR team, but a single bad commit could otherwise
// put a script on the public site. This module neutralizes the tags and URLs that can
// run code or load other pages, while leaving code blocks and inline code untouched
// (Kotlin generics such as `List<Event>` must stay as written).

/** Tags that can run code, load other pages or restyle the whole site. */
const DANGEROUS_TAGS = [
  "script", "iframe", "frame", "frameset", "object", "embed", "applet",
  "style", "link", "meta", "base", "form", "svg", "math", "template",
];

const TAG_PATTERN = new RegExp(`<(/?)(${DANGEROUS_TAGS.join("|")})\\b`, "gi");
/** Inline event handlers such as `onclick=` or `onerror=` inside a tag. */
const HANDLER_PATTERN = /(<[^>]*?)\son[a-z]+\s*=/gi;
/** `javascript:`, `vbscript:` and `data:text/html` URLs. */
const URL_PATTERN = /\b(javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;

/**
 * Neutralizes one piece of prose (no code in it).
 * @param {string} text
 * @returns {{ text: string, changed: boolean }}
 */
function sanitizeProse(text) {
  let out = text.replace(TAG_PATTERN, "&lt;$1$2");
  let previous;
  do {
    previous = out;
    out = out.replace(HANDLER_PATTERN, "$1 data-blocked=");
  } while (out !== previous);
  out = out.replace(URL_PATTERN, "blocked-$1:");
  return { text: out, changed: out !== text };
}

/**
 * Sanitizes a line outside fenced code blocks, skipping its inline code spans.
 * Splitting on backticks puts code spans at the odd indexes.
 */
function sanitizeLine(line) {
  const parts = line.split("`");
  let changed = false;
  for (let i = 0; i < parts.length; i += 2) {
    const result = sanitizeProse(parts[i]);
    parts[i] = result.text;
    changed ||= result.changed;
  }
  return { text: parts.join("`"), changed };
}

/**
 * Sanitizes a whole Markdown document.
 *
 * @param {string} markdown note source
 * @returns {{ text: string, changed: boolean }} the safe source, and whether anything was removed
 */
export function sanitizeMarkdown(markdown) {
  let inFence = false;
  let changed = false;
  const lines = markdown.split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    const result = sanitizeLine(line);
    changed ||= result.changed;
    return result.text;
  });
  return { text: lines.join("\n"), changed };
}
