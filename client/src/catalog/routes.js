import { TOOL_ROUTES } from "../startTool.js";

/** Where a saved item opens. Items come from loadAllWork() (kind "document" | "session"). */
export function routeFor(item) {
  if (item.kind === "session") return `/${item.committed ? "dashboard" : "workshop"}/${item.id}`;
  const route = TOOL_ROUTES[item.type];
  return route ? `/${route}/${item.id}` : "/work";
}
