import { num } from "../../lib/num";

export function defaultData() {
  return { jobStories: [], functionalJobs: [], emotionalJobs: [], socialJobs: [], opportunities: [] };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

/** Opportunity score = importance + max(importance − satisfaction, 0), both 1–10. Underserved when the gap is 3+. */
export function analyzeJtbd(data) {
  const opportunities = list(data?.opportunities).map((o) => {
    const importance = num(o?.importance);
    const satisfaction = num(o?.satisfaction);
    const score = importance + Math.max(importance - satisfaction, 0);
    return { ...o, score: Math.round(score * 10) / 10, underserved: importance - satisfaction >= 3 };
  });
  const ranked = [...opportunities].sort((a, b) => b.score - a.score);
  return {
    opportunities,
    topOpportunity: ranked[0] || null,
    underservedCount: opportunities.filter((o) => o.underserved).length,
    storiesCount: list(data?.jobStories).length,
  };
}
