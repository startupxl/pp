import { num } from "../../lib/num";

export function defaultData() {
  return {
    initiatives: [
      { id: "i1", name: "Refactor API Infrastructure", detail: "Core backend stability and performance", impact: 8, confidence: 9, ease: 5 },
      { id: "i2", name: "New Landing Page Hero", detail: "Optimize conversion rates for Q4", impact: 9, confidence: 7, ease: 8 },
      { id: "i3", name: "LinkedIn Content Automation", detail: "Scale social media presence via API", impact: 6, confidence: 6, ease: 9 },
      { id: "i4", name: "Enterprise Security Audit", detail: "Required for SOC2 compliance path", impact: 10, confidence: 10, ease: 2 },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** ICE score = impact × confidence × ease. Same rule as before; `index` is the idea's stored position. */
export function analyzeIce(data) {
  const initiatives = Array.isArray(data?.initiatives) ? data.initiatives : [];
  const scored = initiatives.map((i, index) => ({ ...i, index, score: num(i?.impact) * num(i?.confidence) * num(i?.ease) }));
  const sorted = [...scored].sort((a, b) => b.score - a.score);
  const avgScore = scored.length ? scored.reduce((s, i) => s + i.score, 0) / scored.length : 0;
  return { scored, sorted, avgScore, maxScore: sorted[0]?.score || 1 };
}
