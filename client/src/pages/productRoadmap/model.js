import { num } from "../../lib/num";

// The roadmap's rules, unchanged from the original page.
export const DEFAULT_QUARTERS = () => [
  { id: "q1", label: "Q1: Foundation", milestones: [] },
  { id: "q2", label: "Q2: Scaling", milestones: [] },
  { id: "q3", label: "Q3: Ecosystem", milestones: [] },
  { id: "q4", label: "Q4: Intelligence", milestones: [] },
];

const ms = (q) => (Array.isArray(q?.milestones) ? q.milestones : []);

export function analyzeRoadmap(quarters) {
  const all = quarters.flatMap(ms);
  if (all.length === 0) {
    return { total: 0, avgProgress: 0, insight: "Add milestones to each quarter to see roadmap health." };
  }
  const avgProgress = Math.round(all.reduce((s, m) => s + num(m.progress), 0) / all.length);
  const perQuarter = quarters.map((q) => ({
    id: q.id,
    label: q.label,
    avg: ms(q).length ? Math.round(ms(q).reduce((s, m) => s + num(m.progress), 0) / ms(q).length) : null,
    count: ms(q).length,
  }));
  const weakest = perQuarter.filter((q) => q.avg !== null).sort((a, b) => a.avg - b.avg)[0];
  const insight = weakest
    ? `${weakest.label} is trailing at ${weakest.avg}% average progress across ${weakest.count} milestone${weakest.count === 1 ? "" : "s"}. Consider moving people or time there.`
    : "Add progress to your milestones to get a health read.";
  return { total: all.length, avgProgress, insight, perQuarter, weakest };
}

/** Move milestone `mi` of quarter `qi` to the end of quarter `qi + dir`. By position, so ids don't matter. */
export function moveMilestone(quarters, qi, mi, dir) {
  const to = qi + dir;
  if (to < 0 || to >= quarters.length) return quarters;
  const item = ms(quarters[qi])[mi];
  if (!item) return quarters;
  return quarters.map((q, i) => {
    if (i === qi) return { ...q, milestones: ms(q).filter((_, j) => j !== mi) };
    if (i === to) return { ...q, milestones: [...ms(q), item] };
    return q;
  });
}
