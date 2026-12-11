// Parses the indented outline used by diagram blocks.
//
//   Label {badge} :: note
//     Child label :: note
//
// Each line is a node; indenting it (by any number of spaces, consistently) makes it a
// child of the closest less-indented line above. `:: note` adds a short explanation and
// `{badge}` a small tag, such as where the thing is stored. The badge may also end the
// line, after the note (`Label :: note {badge}`). Blank lines are ignored.

/**
 * @typedef {object} TreeNode
 * @property {string} label
 * @property {string} [badge]
 * @property {string} [note]
 * @property {TreeNode[]} children
 */

/**
 * Splits one line into label, badge and note.
 * @param {string} text the line without its indentation
 * @returns {Omit<TreeNode, "children">}
 */
export function parseItem(text) {
  const [head, ...rest] = text.split(" :: ");
  const { text: label, badge: headBadge } = takeBadge(head);
  const { text: note, badge: noteBadge } = takeBadge(rest.join(" :: "));
  return { label, badge: headBadge ?? noteBadge, note: note || undefined };
}

/**
 * Takes a `{badge}` off the end of [text].
 * @param {string} text
 * @returns {{ text: string, badge: string | undefined }}
 */
function takeBadge(text) {
  const match = /\s*\{([^}]+)\}\s*$/.exec(text);
  return {
    text: (match ? text.slice(0, match.index) : text).trim(),
    badge: match?.[1].trim(),
  };
}

/**
 * @param {string} source the content of the diagram block
 * @returns {TreeNode[]} the top-level nodes
 */
export function parseTree(source) {
  const roots = [];
  const stack = []; // { indent, node }
  for (const raw of source.split(/\r?\n/)) {
    if (raw.trim() === "") continue;
    const indent = raw.length - raw.trimStart().length;
    const node = { ...parseItem(raw.trim()), children: [] };
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    if (stack.length) stack[stack.length - 1].node.children.push(node);
    else roots.push(node);
    stack.push({ indent, node });
  }
  return roots;
}
