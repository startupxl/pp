import { num } from "../../lib/num";

// Sprint planning's rules, unchanged from the original page (labels in sentence case).
export function healthFor(committed, capacity) {
  if (capacity <= 0) return { label: "No capacity set", tone: "bg-bg-soft text-ink-3" };
  const pct = (committed / capacity) * 100;
  if (committed === 0) return { label: "Not started", tone: "bg-bg-soft text-ink-3" };
  if (pct > 100) return { label: "Overloaded", tone: "bg-flag-tint text-flag" };
  if (pct >= 85) return { label: "Balanced", tone: "bg-success-tint text-success-ink" };
  if (pct >= 50) return { label: "Light", tone: "bg-accent-tint text-accent" };
  return { label: "Underused", tone: "bg-bg-soft text-ink-3" };
}

export function sprintStats(data) {
  const sprint = Array.isArray(data?.sprint) ? data.sprint : [];
  const capacity = num(data?.capacity ?? 60);
  const committed = sprint.reduce((s, t) => s + num(t.points), 0);
  const utilizationPct = capacity > 0 ? Math.min(100, Math.round((committed / capacity) * 100)) : 0;
  return { capacity, committed, utilizationPct, health: healthFor(committed, capacity) };
}

/** Move the task at `index` from list `from` to the end of the other list, keeping every field. */
export function moveTask(data, from, index) {
  const to = from === "backlog" ? "sprint" : "backlog";
  const src = Array.isArray(data[from]) ? data[from] : [];
  const item = src[index];
  if (!item) return data;
  return { ...data, [from]: src.filter((_, i) => i !== index), [to]: [...(Array.isArray(data[to]) ? data[to] : []), item] };
}
