const txt = (v) => String(v ?? "");

// Rule-based checks, unchanged from the old page (safe for a node with no text).
export function computeIntegrity(nodes) {
  const list = Array.isArray(nodes) ? nodes : [];
  const root = list.find((n) => !n.parentId);
  const nonRoot = list.filter((n) => n.parentId);
  const leaves = list.filter((n) => !list.some((c) => c.parentId === n.id));
  const nonRootLeaves = leaves.filter((n) => n.parentId);
  const filledLeaves = nonRootLeaves.filter((n) => n.text && n.text !== "New node");
  const pathCoverage = nonRootLeaves.length ? Math.round((filledLeaves.length / nonRootLeaves.length) * 100) : 0;

  const byParent = {};
  nonRoot.forEach((n) => {
    (byParent[n.parentId] ||= []).push(n);
  });
  let fallacyCount = 0;
  Object.values(byParent).forEach((siblings) => {
    const seen = new Set();
    siblings.forEach((s) => {
      const key = txt(s.text).trim().toLowerCase();
      if (key && seen.has(key)) fallacyCount += 1;
      seen.add(key);
    });
  });

  const mutuallyExclusive = fallacyCount === 0 && nonRoot.length > 0;
  const exhaustive = Object.values(byParent).every((siblings) => siblings.length >= 2) && Object.keys(byParent).length > 0;
  const evidenceAnchored = nonRootLeaves.length > 0 && nonRootLeaves.every((n) => txt(n.text).trim().length >= 20);

  return {
    pathCoverage,
    fallacyCount,
    hasRoot: Boolean(root),
    nodeCount: list.length,
    checklist: [
      { key: "exclusivity", label: "Branches don't repeat", description: "Every branch under the same question is clearly different.", done: mutuallyExclusive },
      { key: "exhaustive", label: "Every branch splits in two or more", description: "Add \"Other\" where you can't name every option.", done: exhaustive },
      { key: "evidence", label: "Every end point has detail (20+ characters)", description: "A source, a number or a next step.", done: evidenceAnchored },
    ],
  };
}

export function integrityLevel(integrity) {
  const doneCount = integrity.checklist.filter((c) => c.done).length;
  if (integrity.fallacyCount > 0) return "Needs Review";
  if (doneCount === integrity.checklist.length && integrity.pathCoverage >= 80) return "Optimal";
  if (doneCount >= 1) return "Developing";
  return "Early";
}

export function toMermaid(nodes) {
  const list = Array.isArray(nodes) ? nodes : [];
  const lines = ["graph TD"];
  const safe = (id) => `n${String(id).replace(/[^a-zA-Z0-9]/g, "")}`;
  list.forEach((n) => {
    lines.push(`  ${safe(n.id)}["${(n.text || "Untitled").replace(/"/g, "'")}"]`);
  });
  list.filter((n) => n.parentId).forEach((n) => lines.push(`  ${safe(n.parentId)} --> ${safe(n.id)}`));
  return lines.join("\n");
}

export function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ROOT = { id: "root", text: "What is the primary obstacle to user conversion?", x: 40, y: 260, parentId: null };
export const withRoot = (data) => ({ ...data, nodes: Array.isArray(data?.nodes) && data.nodes.length ? data.nodes : [ROOT] });
