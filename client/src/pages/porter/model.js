// Generic strategies: the page's existing word-count read, in sentence case.
export const QUADRANTS = [
  { key: "costLeadership", title: "Cost leadership", scope: "Whole market", basis: "Lowest cost", placeholder: "How you'll be cheapest for everyone, e.g. scale buying, lean operations" },
  { key: "differentiation", title: "Differentiation", scope: "Whole market", basis: "Clearly different", placeholder: "What makes you different that most buyers will pay for" },
  { key: "focusedCost", title: "Focused cost", scope: "One niche", basis: "Lowest cost", placeholder: "Which niche you'll serve cheapest, and how" },
  { key: "focusedDifferentiation", title: "Focused differentiation", scope: "One niche", basis: "Clearly different", placeholder: "Which niche you'll serve better than anyone, and how" },
];
export const STRATEGY_OPTIONS = ["Cost Leader", "Differentiated", "Focused Cost", "Focused Differentiation", "Unclear"];
const MAP = { "Cost Leader": "costLeadership", Differentiated: "differentiation", "Focused Cost": "focusedCost", "Focused Differentiation": "focusedDifferentiation" };
export const quadrantForStrategy = (s) => MAP[s] || null;

const words = (t) => String(t || "").trim().split(/\s+/).filter(Boolean).length;

export function analyzeStrategy(quadrants = {}) {
  const q = quadrants || {};
  const cost = words(q.costLeadership) + words(q.focusedCost);
  const diff = words(q.differentiation) + words(q.focusedDifferentiation);
  const broad = words(q.costLeadership) + words(q.differentiation);
  const niche = words(q.focusedCost) + words(q.focusedDifferentiation);
  const total = cost + diff;
  const diffPct = total ? Math.round((diff / total) * 100) : 50;
  const stuckInMiddle = cost > 0 && diff > 0 && Math.abs(cost - diff) <= 2;
  const advice = [];
  if (!total) advice.push("Fill in at least one quadrant to see where your strategy leans.");
  else {
    if (stuckInMiddle) advice.push("Your thinking is split evenly between cost and difference. Watch for being stuck in the middle, committed to neither.");
    if (diff > 0) advice.push("Check that the whole market values what makes you different, not just one niche.");
    if (cost > 0) advice.push("Check that your cost advantage (scale, process, sourcing) is hard for rivals to copy.");
    if (niche > broad) advice.push("Most of your detail is in the niche quadrants. Consider committing fully to one niche.");
  }
  return {
    leaning: diffPct >= 50 ? "Differentiation" : "Cost leadership",
    leaningPct: diffPct >= 50 ? diffPct : 100 - diffPct,
    stuckInMiddle,
    advice: advice.slice(0, 3),
    hasContent: total > 0,
  };
}
