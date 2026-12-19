import { num } from "../../lib/num";

export function defaultData() {
  return {
    weeks: ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5"],
    departments: [
      { id: "dep1", name: "Product Design", capacityHours: 45, hours: [42, 45, 52, 60, 48] },
      { id: "dep2", name: "Engineering", capacityHours: 45, hours: [58, 62, 65, 55, 45] },
      { id: "dep3", name: "Marketing", capacityHours: 40, hours: [30, 32, 35, 42, 45] },
    ],
    openHeadcount: 6,
    projectedGapRoles: 8,
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

/** "Over" at 120%+ of capacity, "Full" at 100%+, else "". */
export function cellTier(hours, capacity) {
  const c = num(capacity);
  const pct = c > 0 ? (num(hours) / c) * 100 : 0;
  return pct >= 120 ? "Over" : pct >= 100 ? "Full" : "";
}

/** Each team's average booked hours against its weekly capacity. Same formula as before. */
export function analyzeCapacity(data) {
  const withAvg = list(data?.departments).map((d) => {
    const hours = list(d?.hours);
    const avgHours = hours.length ? hours.reduce((s, h) => s + num(h), 0) / hours.length : 0;
    const cap = num(d?.capacityHours);
    return { ...d, avgHours, utilization: cap > 0 ? (avgHours / cap) * 100 : 0 };
  });
  const overloaded = withAvg.filter((d) => d.utilization > 100).sort((a, b) => b.utilization - a.utilization);
  const globalUtilization = withAvg.length ? Math.round(withAvg.reduce((s, d) => s + d.utilization, 0) / withAvg.length) : 0;
  return { withAvg, overloaded, globalUtilization };
}
