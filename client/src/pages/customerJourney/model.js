import { num } from "../../lib/num";

export function defaultStages() {
  return [
    { id: "awareness", name: "Awareness", subtitle: "Problem Recognition", actions: [], feelings: "", touchpoints: [], friction: 20 },
    { id: "consideration", name: "Consideration", subtitle: "Solution Research", actions: [], feelings: "", touchpoints: [], friction: 30 },
    { id: "purchase", name: "Purchase", subtitle: "Decision & Buy-in", actions: [], feelings: "", touchpoints: [], friction: 25 },
    { id: "onboarding", name: "Onboarding", subtitle: "First Value Trip", actions: [], feelings: "", touchpoints: [], friction: 15 },
    { id: "retention", name: "Retention", subtitle: "Loyal Advocate", actions: [], feelings: "", touchpoints: [], friction: 10 },
  ];
}

/** Stages missing or empty get the five defaults, in memory only. */
export function withDefaults(stored) {
  const merged = { stages: defaultStages(), ...(stored || {}) };
  if (!Array.isArray(merged.stages) || merged.stages.length === 0) merged.stages = defaultStages();
  return merged;
}

export const frictionLevel = (f) => (num(f) >= 60 ? "High" : num(f) >= 35 ? "Medium" : "Low");

/** Health = 100 − average friction. The riskiest stage has the most friction (first one wins a tie). */
export function analyzeJourney(data) {
  const stages = Array.isArray(data?.stages) ? data.stages : [];
  if (stages.length === 0) return { journeyHealth: 100, riskiestStage: null, avgFriction: 0 };
  const avgFriction = stages.reduce((s, st) => s + num(st?.friction), 0) / stages.length;
  const riskiestStage = stages.reduce((best, st) => (num(st?.friction) > num(best?.friction) ? st : best), stages[0]);
  return { journeyHealth: Math.max(0, Math.round(100 - avgFriction)), riskiestStage, avgFriction };
}
