import { num, numOrNull } from "../../lib/num";

// Performance review rules, unchanged from the original page (tiers in sentence case).
export function defaultData() {
  return {
    employeeName: "",
    role: "",
    reviewCycle: "",
    manager: "",
    competencies: [
      { id: "execution", name: "Execution", rating: 4, notes: "" },
      { id: "culture", name: "Culture", rating: 4, notes: "" },
      { id: "strategy", name: "Strategy", rating: 3, notes: "" },
      { id: "growth", name: "Growth", rating: 4, notes: "" },
    ],
    okrs: [],
    developmentGoals: [],
    strengths: "",
    improvements: "",
    managerNotes: "",
  };
}

// Deterministic, no external call.
export function analyzeReview(data) {
  const competencies = Array.isArray(data?.competencies) ? data.competencies : [];
  const okrs = Array.isArray(data?.okrs) ? data.okrs : [];
  const goals = Array.isArray(data?.developmentGoals) ? data.developmentGoals : [];

  if (competencies.length === 0) {
    return { hasContent: false, summary: "Rate competencies and add OKRs to generate a review synthesis." };
  }

  const avgRating = competencies.reduce((s, c) => s + num(c.rating), 0) / competencies.length;
  const weakest = [...competencies].sort((a, b) => num(a.rating) - num(b.rating))[0];
  const strongest = [...competencies].sort((a, b) => num(b.rating) - num(a.rating))[0];
  const okrAvg = okrs.length ? okrs.reduce((s, o) => s + num(o.progress), 0) / okrs.length : null;
  const goalsDone = goals.filter((g) => g.done).length;

  let summary = `Overall rating averages ${avgRating.toFixed(1)}/5, led by "${strongest.name}".`;
  if (numOrNull(weakest.rating) !== null && num(weakest.rating) <= 3) {
    summary += ` "${weakest.name}" is the lowest scoring area (${weakest.rating}/5). Make this the focus of the next development cycle.`;
  }
  if (okrAvg !== null) {
    summary += ` OKR progress is tracking at ${Math.round(okrAvg)}%.`;
  }

  let tier;
  if (avgRating >= 4.5) tier = "Exceptional";
  else if (avgRating >= 3.8) tier = "Exceeds expectations";
  else if (avgRating >= 3) tier = "Meets expectations";
  else tier = "Needs improvement";

  return {
    hasContent: true,
    summary,
    avgRating: Math.round(avgRating * 10) / 10,
    tier,
    okrAvg: okrAvg !== null ? Math.round(okrAvg) : null,
    goalsDone,
    goalsTotal: goals.length,
    weakest,
  };
}
