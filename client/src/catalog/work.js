import { api } from "../api.js";
import { FRAMEWORK_GUIDES } from "../frameworkGuides.js";

/** Display name of the framework behind a saved item. */
export function frameworkName(item) {
  const tool = item.kind === "session" ? "swot" : item.type;
  return FRAMEWORK_GUIDES[tool]?.name || "Framework";
}

/** Tool key behind a saved item. */
export function toolOf(item) {
  return item.kind === "session" ? "swot" : item.type;
}

/** All of the user's documents and SWOT sessions, newest first. */
export async function loadAllWork() {
  const [docs, sessions] = await Promise.all([
    api.listDocuments().catch(() => ({ documents: [] })),
    api.getSessions().catch(() => ({ sessions: [] })),
  ]);
  const items = [
    ...(docs?.documents || []).map((d) => ({ ...d, kind: "document" })),
    ...(sessions?.sessions || []).map((s) => ({ ...s, kind: "session" })),
  ];
  return items.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}
