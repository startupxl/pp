import { num, numOrNull } from "../../lib/num";

export function defaultData() {
  return {
    accounts: [
      { id: "a1", name: "Starlight Interactive", tier: "Enterprise", score: 92, arr: 85000, tickets7d: 2, nextStep: "Quarterly Review" },
      { id: "a2", name: "Echo Systems", tier: "Growth", score: 64, arr: 22500, tickets7d: 8, nextStep: "Deep Dive Call" },
      { id: "a3", name: "Nexus Cloud Corp", tier: "Enterprise", score: 28, arr: 45000, tickets7d: 0, nextStep: "Executive Alert" },
    ],
    renewals: [
      { id: "r1", name: "Acme Global", amount: 85000, date: "", status: "On Track" },
      { id: "r2", name: "Velocity Tech", amount: 22500, date: "", status: "Negotiating" },
    ],
    expansions: [
      { id: "e1", name: "Prism Data", amount: 15000, trigger: "Storage limit reached (95%)", type: "Upsell" },
      { id: "e2", name: "CloudFlow", amount: 8000, trigger: "10+ seats added last week", type: "Cross-sell" },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

/** 70+ stable, 40+ at risk, else critical. A blank score is "Not scored". */
export function healthTier(score) {
  const s = numOrNull(score);
  if (s === null) return "Not scored";
  return s >= 70 ? "Stable" : s >= 40 ? "At risk" : "Critical";
}

/** Average health (scored accounts only), revenue at risk, renewals and expansion. */
export function analyzeHealth(data) {
  const accounts = list(data?.accounts);
  const scored = accounts.filter((a) => numOrNull(a?.score) !== null);
  const avgScore = scored.length ? Math.round(scored.reduce((s, a) => s + num(a.score), 0) / scored.length) : 0;
  const critical = scored.filter((a) => num(a.score) < 40);
  const criticalArr = critical.reduce((s, a) => s + num(a?.arr), 0);
  const expansionTotal = list(data?.expansions).reduce((s, e) => s + num(e?.amount), 0);
  const renewalTotal = list(data?.renewals).reduce((s, r) => s + num(r?.amount), 0);
  return { avgScore, scoredCount: scored.length, critical, criticalArr, expansionTotal, renewalTotal };
}
