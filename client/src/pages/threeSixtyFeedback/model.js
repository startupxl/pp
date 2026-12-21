import { num, numOrNull } from "../../lib/num";

// 360 feedback rules, unchanged from the original page.
export const JOHARI = [
  { key: "open", label: "Open", hint: "Known to you and to others." },
  { key: "blind", label: "Blind spot", hint: "Others see it; you don't." },
  { key: "hidden", label: "Hidden", hint: "You know it; others don't." },
];
export const PRIORITIES = ["High", "Medium", "Low"];

export function defaultData() {
  return {
    competencies: [
      { id: "c1", name: "Strategic Vision", score: 4 },
      { id: "c2", name: "Operational Excellence", score: 4 },
      { id: "c3", name: "Emotional Intelligence", score: 3 },
      { id: "c4", name: "Team Development", score: 3 },
    ],
    johari: { open: [], blind: [], hidden: [] },
    keepDoing: [],
    startDoing: [],
  };
}

export function analyzeFeedback(data) {
  const competencies = Array.isArray(data?.competencies) ? data.competencies : [];
  if (competencies.length === 0) {
    return { hasContent: false, summary: "Add competency scores and quadrant notes to get a read on blind spots.", avg: 0, weakest: null, blindSpotCount: 0 };
  }
  const avg = competencies.reduce((s, c) => s + num(c.score), 0) / competencies.length;
  const weakest = [...competencies].sort((a, b) => num(a.score) - num(b.score))[0];
  const blindSpotCount = (data.johari?.blind || []).length;
  const keepCount = (data.keepDoing || []).length;
  const startCount = (data.startDoing || []).length;
  let summary;
  if (blindSpotCount >= 2) {
    summary = `${blindSpotCount} blind spots were flagged. Others see these and you likely don't, so address them before your next 1:1 cycle.`;
  } else if (weakest && numOrNull(weakest.score) !== null && num(weakest.score) <= 3) {
    summary = `"${weakest.name}" is the lowest-rated competency (${weakest.score}/5). Pair it with a start-doing action to close the gap.`;
  } else {
    summary = "Scores are consistently strong and no major blind spots were flagged. Focus development on stretch goals rather than closing gaps.";
  }
  const balance =
    startCount > keepCount
      ? "More growth areas than strengths were raised, so expect this cycle to feel like a stretch."
      : "Feedback leans toward reinforcing strengths. Good for retention, but watch for complacency.";
  return { hasContent: true, summary, avg: Math.round(avg * 10) / 10, weakest, blindSpotCount, balance };
}
