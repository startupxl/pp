// A SWOT session for a specialty coffee roaster, with the engine's analysis.
export const title = "Coffee subscriptions: should we expand?";
const analysis = {
  quadrants: {
    strengths: [{ text: "Loyal local customer base" }, { text: "Award-winning single-origin roasts" }],
    weaknesses: [{ text: "No online ordering today" }, { text: "Small marketing budget" }],
    opportunities: [{ text: "Growing demand for home brewing" }, { text: "Office coffee contracts" }],
    threats: [{ text: "National subscription brands" }, { text: "Rising green-bean prices" }],
  },
  metrics: { marketViability: 81, riskIndex: 17, roi: "2.9x", timelineIntegrity: 92, burnRateOptimization: -12 },
  insights: [
    { icon: "trending_up", title: "Growth Strategy", body: "Double down on loyal local customers.", tags: ["PRIORITY: HIGH", "ACTIONABLE"] },
    { icon: "shield", title: "Risk Mitigation", body: "Address no online ordering before it blocks growth.", tags: ["URGENCY: MID"] },
    { icon: "military_tech", title: "Competitive Edge", body: "Use home-brewing demand as the wedge.", tags: ["LONG-TERM"] },
  ],
  executiveSummary: "Subscriptions show real upside, anchored by a loyal local base.",
  generatedAt: "2026-12-10T09:00:00.000Z",
};
export const full = {
  id: 1,
  title,
  contextText: "We roast specialty coffee in Pune and sell through two cafes. We want to launch home subscriptions.",
  stage: "analysis",
  committed: false,
  analysis,
};
export const fresh = { id: 1, title, contextText: "", stage: "context", committed: false, analysis: null };
export const committed = { ...full, stage: "strategy", committed: true };
export { analysis };
