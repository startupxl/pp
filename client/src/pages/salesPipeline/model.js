import { num } from "../../lib/num";

export const STAGES = [
  { id: "discovery", label: "Discovery" },
  { id: "qualified", label: "Qualified" },
  { id: "proposal", label: "Proposal" },
  { id: "negotiation", label: "Negotiation" },
  { id: "closed", label: "Closed" },
];

export function defaultData() {
  return {
    deals: [
      { id: "d1", name: "Stellar Labs Integration", stage: "discovery", value: 24500, winProb: 20 },
      { id: "d2", name: "Lumina Global Rollout", stage: "qualified", value: 68000, winProb: 45 },
      { id: "d3", name: "Vanguard Systems", stage: "proposal", value: 112000, winProb: 70 },
      { id: "d4", name: "NexGen Logistics", stage: "negotiation", value: 250000, winProb: 90 },
      { id: "d5", name: "BlueWave Agency", stage: "closed", value: 85000, winProb: 100 },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const isStage = (id) => STAGES.some((s) => s.id === id);

const valueOf = (deals) => deals.reduce((sum, d) => sum + num(d.value), 0);

/** Totals per stage, value × chance forecast, open and closed value. Same rules as before; `index` is the deal's stored position. */
export function analyzePipeline(data) {
  const deals = (Array.isArray(data?.deals) ? data.deals : []).map((d, index) => ({ ...d, index }));
  const byStage = STAGES.map((s) => {
    const own = deals.filter((d) => d.stage === s.id);
    return { ...s, deals: own, value: valueOf(own) };
  });
  return {
    byStage,
    other: deals.filter((d) => !isStage(d.stage)),
    weightedForecast: deals.reduce((sum, d) => sum + num(d.value) * (num(d.winProb) / 100), 0),
    totalPipeline: valueOf(deals.filter((d) => d.stage !== "closed")),
    closedWon: valueOf(deals.filter((d) => d.stage === "closed")),
    total: deals.length,
  };
}
