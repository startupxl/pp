import { leader } from "../../lib/leader";

export const SOURCES = ["LinkedIn", "Referral", "Organic", "Other"];
export const STATUSES = ["Hot", "Warm", "Cold"];

export function defaultData() {
  return {
    leads: [
      { id: "l1", name: "Jordan Dorsey", company: "CloudScale", status: "Hot", source: "LinkedIn", nextAction: "Intro Call" },
      { id: "l2", name: "Sarah Miller", company: "FinTech Solutions", status: "Warm", source: "Referral", nextAction: "Send Case Study" },
      { id: "l3", name: "Marcus King", company: "GreenAgri", status: "Cold", source: "Organic", nextAction: "Follow-up Bump" },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** Leads per source, how many are hot, and the source with the most (null on a tie, so the page never claims a false leader). */
export function analyzeLeads(data) {
  const leads = Array.isArray(data?.leads) ? data.leads : [];
  const bySource = SOURCES.map((source) => ({ source, count: leads.filter((l) => l?.source === source).length }));
  const unlisted = leads.filter((l) => !SOURCES.includes(l?.source)).length;
  return {
    bySource,
    unlisted,
    maxCount: Math.max(1, unlisted, ...bySource.map((s) => s.count)),
    hotCount: leads.filter((l) => l?.status === "Hot").length,
    topSource: leader(leads.map((l) => l?.source)),
    total: leads.length,
  };
}
