/**
 * Add a branch under the node whose text matches parentText (trimmed, any case),
 * or under the root. Returns the new node list, or null when there is nothing to add.
 */
export function addBranch(nodes, { text, parentText } = {}, id) {
  const clean = String(text ?? "").trim();
  const list = Array.isArray(nodes) ? nodes : [];
  const root = list.find((n) => !n.parentId);
  if (!clean || !root) return null;
  const wanted = String(parentText ?? "").trim().toLowerCase();
  const parent = (wanted && list.find((n) => String(n.text ?? "").trim().toLowerCase() === wanted)) || root;
  const siblings = list.filter((n) => n.parentId === parent.id);
  const px = Number.isFinite(parent.x) ? parent.x : 40;
  const py = Number.isFinite(parent.y) ? parent.y : 40;
  return [...list, { id, text: clean, parentId: parent.id, x: px + 260, y: py + siblings.length * 110 }];
}
