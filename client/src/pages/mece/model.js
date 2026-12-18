const txt = (v) => String(v ?? "");

function siblingsByParent(nodes) {
  const byParent = {};
  (Array.isArray(nodes) ? nodes : []).forEach((n) => {
    if (n.parentId) (byParent[n.parentId] ||= []).push(n);
  });
  return byParent;
}

// Rule-based check, unchanged from the old page (without the timestamp it kept in state).
export function runAudit(nodes) {
  let overlaps = false;
  let gaps = false;
  Object.values(siblingsByParent(nodes)).forEach((siblings) => {
    const texts = siblings.map((s) => txt(s.text).trim().toLowerCase());
    if (new Set(texts).size !== texts.length) overlaps = true;
    if (siblings.length < 2) gaps = true;
  });
  return { overlaps, gaps };
}

/** The same rules, per parent, so the page can say where. */
export function auditDetails(nodes) {
  const overlaps = [];
  const gaps = [];
  Object.entries(siblingsByParent(nodes)).forEach(([parentId, siblings]) => {
    const texts = siblings.map((s) => txt(s.text).trim().toLowerCase());
    const dupes = texts.filter((t, i) => texts.indexOf(t) !== i);
    if (dupes.length) overlaps.push({ parentId, empty: dupes.every((t) => t === "") });
    if (siblings.length < 2) gaps.push(parentId);
  });
  return { overlaps, gaps };
}

/** Indented outline, moved from the old "Export Logic". */
export function toOutline(nodes) {
  const list = Array.isArray(nodes) ? nodes : [];
  // Old code grouped the root under "root" too, so a root whose id is "root" (every new document) was its own child.
  const byParent = siblingsByParent(list);
  const root = list.find((n) => !n.parentId);
  const render = (node, depth) =>
    depth > 50 ? "" : "  ".repeat(depth) + "- " + txt(node.text) + "\n" + (byParent[node.id] || []).map((c) => render(c, depth + 1)).join("");
  return root ? render(root, 0) : "";
}

export const ROOT = { id: "root", text: "What is the core problem we're decomposing?", x: 40, y: 260, parentId: null };
export const withRoot = (data) => ({ ...data, nodes: Array.isArray(data?.nodes) && data.nodes.length ? data.nodes : [ROOT] });
