import { num } from "../../lib/num";

export const COLUMNS = [
  { key: "must", label: "Must have" },
  { key: "should", label: "Should have" },
  { key: "could", label: "Could have" },
  { key: "wont", label: "Won't have" },
];

export const PRESSURE_TEXT = {
  overloaded: (share) => `Must haves take ${share} of the hours. Move some down or cut scope.`,
  light: (share) => `Must haves take only ${share} of the hours, so there's room for should and could items.`,
  balanced: (share) => `Must haves take ${share} of the hours. The scope looks balanced.`,
};

export function defaultData() {
  return {
    tasks: [
      { id: "t1", column: "must", category: "Engineering", title: "Core Authentication API", hours: 120 },
      { id: "t2", column: "must", category: "Product", title: "Data Encryption Layer", hours: 45 },
      { id: "t3", column: "should", category: "UX Design", title: "Dark Mode Interface", hours: 32 },
      { id: "t4", column: "could", category: "Social", title: "Slack Integration", hours: 18 },
      { id: "t5", column: "wont", category: "Marketing", title: "Custom Email Templates", hours: 40 },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const isColumn = (key) => COLUMNS.some((c) => c.key === key);

const hoursOf = (items) => items.reduce((s, t) => s + num(t.hours), 0);

/** Hours per priority and how much the must haves take. Same thresholds as before; `index` is the item's stored position. */
export function analyzeMoscow(data) {
  const items = (Array.isArray(data?.tasks) ? data.tasks : []).map((t, index) => ({ ...t, index }));
  const totalHours = hoursOf(items);
  const byColumn = Object.fromEntries(
    COLUMNS.map((c) => {
      const own = items.filter((t) => t.column === c.key);
      return [c.key, { items: own, hours: hoursOf(own) }];
    })
  );
  const other = items.filter((t) => !isColumn(t.column));
  const mustPct = totalHours > 0 ? (byColumn.must.hours / totalHours) * 100 : 0;
  let pressure = "balanced";
  if (mustPct >= 60) pressure = "overloaded";
  else if (mustPct <= 20 && totalHours > 0) pressure = "light";
  return { byColumn, other, totalHours, mustPct, pressure };
}
