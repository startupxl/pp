import { num } from "../../lib/num";

// Innovation sandbox: the page's existing samples, scoring read and board moves.
export function sampleSandbox() {
  return {
    hypotheses: [
      { id: "h1", title: "Usage-based pricing tier for SMB segment", category: "SaaS / Pricing", stage: "testing", score: 8.4, note: "Early interviews show strong willingness-to-pay signal among 20-50 seat teams." },
      { id: "h2", title: "AI co-pilot for onboarding flow", category: "Product / AI", stage: "testing", score: 7.1, note: "Prototype reduced time-to-first-value in 6 of 9 usability sessions." },
      { id: "h3", title: "Vertical package for fintech compliance teams", category: "SaaS / Fintech", stage: "testing", score: 6.5, note: "Two design partners lined up; regulatory scope still being defined." },
    ],
    promoted: [
      { id: "p1", title: "Self-serve trial-to-paid flow", status: "Q4 Start" },
      { id: "p2", title: "Slack-native notifications", status: "In Design" },
    ],
    graveyard: [
      { id: "g1", title: "Marketplace for third-party plugins", reason: "Market Saturation", date: "Sep 2026" },
      { id: "g2", title: "Native mobile app", reason: "High Tech Friction", date: "Aug 2026" },
    ],
    researchSnippets: [
      { id: "r1", quote: "I'd pay more if I only got billed for the seats my team actually uses.", source: "Customer interview, SMB segment" },
      { id: "r2", quote: "Onboarding took us three weeks longer than we expected — nobody walked us through it.", source: "Churn exit interview" },
    ],
  };
}

// Deterministic heuristic — no external LLM call.
export function analyzeSandbox(data = {}) {
  const hyps = Array.isArray(data.hypotheses) ? data.hypotheses : [];
  const avgScore = hyps.length ? hyps.reduce((s, h) => s + num(h.score), 0) / hyps.length : 0;
  const readyToPromote = hyps.filter((h) => Number(h.score) >= 8);
  const needsAttention = hyps.filter((h) => Number(h.score) < 5);
  const categoryCount = {};
  hyps.forEach((h) => {
    categoryCount[h.category] = (categoryCount[h.category] || 0) + 1;
  });
  const topCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0];
  return { avgScore, readyToPromote, needsAttention, topCategory };
}


const list = (v) => (Array.isArray(v) ? v : []);

/** The page's existing promote move: off the testing board, onto the roadmap. */
export function promote(data, index, now = Date.now()) {
  const hyps = list(data.hypotheses);
  const h = hyps[index];
  if (!h) return data;
  return {
    ...data,
    hypotheses: hyps.filter((_, i) => i !== index),
    promoted: [...list(data.promoted), { id: `p${now}`, title: h.title, status: "Backlog" }],
  };
}

/** The page's existing kill move: off the testing board, into the graveyard. */
export function retire(data, index, now = new Date()) {
  const hyps = list(data.hypotheses);
  const h = hyps[index];
  if (!h) return data;
  return {
    ...data,
    hypotheses: hyps.filter((_, i) => i !== index),
    graveyard: [
      ...list(data.graveyard),
      { id: `g${now.getTime()}`, title: h.title, reason: "Deprioritized", date: now.toLocaleDateString("en-US", { month: "short", year: "numeric" }) },
    ],
  };
}
