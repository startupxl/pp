import { num, numOrNull } from "../../lib/num";

export function defaultData() {
  return {
    northStar: { label: "Meaningful Connections Established", current: 2842, target: 4000 },
    dailyActive: [
      { day: "Mon", pct: 40 },
      { day: "Tue", pct: 55 },
      { day: "Wed", pct: 42 },
      { day: "Thu", pct: 72 },
      { day: "Fri", pct: 65 },
      { day: "Sat", pct: 20 },
      { day: "Sun", pct: 15 },
    ],
    cohorts: [
      { id: "co1", label: "Oct 02", size: 1240, retention: [100, 42, 38, 31, 28, 24] },
      { id: "co2", label: "Oct 09", size: 1412, retention: [100, 45, 41, 35, 30] },
      { id: "co3", label: "Oct 16", size: 988, retention: [100, 40, 36, 32] },
    ],
    features: [
      { id: "f1", name: "Strategy generator", adoption: 82 },
      { id: "f2", name: "Execution roadmap", adoption: 64 },
      { id: "f3", name: "Team portal", adoption: 41 },
      { id: "f4", name: "Custom workspaces", adoption: 29 },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);
const average = (values) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0);

/** A percentage kept between 0 and 100, decimals and all. */
export const clampPct = (v) => Math.min(100, Math.max(0, num(v)));

/** Same formulas as before. Week 1 retention skips cohorts with nothing entered yet; a real 0 counts. */
export function analyzeAnalytics(data) {
  const { current, target } = data?.northStar || {};
  const cohorts = list(data?.cohorts);
  const features = list(data?.features).filter(Boolean);
  return {
    northStarPct: num(target) > 0 ? Math.min(100, (num(current) / num(target)) * 100) : 0,
    avgDau: average(list(data?.dailyActive).map((d) => num(d?.pct))),
    avgWk1Retention: average(cohorts.map((c) => numOrNull(list(c?.retention)[1])).filter((v) => v !== null)),
    topFeature: features.reduce((max, f) => (max === null || num(f.adoption) > num(max.adoption) ? f : max), null),
    laggingFeature: features.reduce((min, f) => (min === null || num(f.adoption) < num(min.adoption) ? f : min), null),
    weekCount: Math.max(0, ...cohorts.map((c) => list(c?.retention).length)),
  };
}

/** Sets one week, filling skipped weeks with blanks and dropping blanks left at the end. */
export function setRetention(retention, week, value) {
  const next = [...list(retention)];
  while (next.length < week) next.push("");
  next[week] = value;
  while (next.length && next.at(-1) === "") next.pop();
  return next;
}

/** Background for a retention cell: darker means more people stayed. Light enough for dark text. */
export function cellShade(value) {
  const v = numOrNull(value);
  if (v === null) return "bg-bg";
  if (v < 25) return "bg-accent/10";
  if (v < 50) return "bg-accent/20";
  if (v < 75) return "bg-accent/30";
  return "bg-accent/45";
}
