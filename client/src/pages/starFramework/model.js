import { joinFilled } from "../../lib/text";

const txt = (v) => String(v ?? "");

export const STEPS = [
  { key: "situation", letter: "S", label: "Situation", hint: "Set the scene: where, when, who was involved and what was at stake." },
  { key: "task", letter: "T", label: "Task", hint: "What were you responsible for? What was the goal?" },
  { key: "action", letter: "A", label: "Action", hint: "What did you do? Steps taken, tools used, obstacles overcome." },
  { key: "result", letter: "R", label: "Result", hint: "What changed? Metrics, money or time saved, recognition, lessons." },
];

export const STRONG_VERBS = [
  "led", "spearheaded", "architected", "built", "launched", "drove", "delivered", "designed",
  "implemented", "scaled", "mentored", "negotiated", "reduced", "increased", "optimized",
  "created", "transformed", "pioneered", "streamlined",
];

// Rule-based scoring, unchanged from the old page.
export function analyzeStar(data = {}) {
  const filled = STEPS.filter((s) => txt(data[s.key]).trim().length > 0);
  if (filled.length === 0) {
    return { hasContent: false, summary: "Fill in Situation, Task, Action and Result to get an impact score.", impactScore: 0 };
  }
  const missing = STEPS.filter((s) => !txt(data[s.key]).trim()).map((s) => s.label);
  const quantified = txt(data.result).match(/\d+(\.\d+)?%?/g) || [];
  const actionText = txt(data.action).toLowerCase();
  const verbsUsed = STRONG_VERBS.filter((v) => actionText.includes(v));
  const completenessScore = (filled.length / STEPS.length) * 50;
  const quantScore = Math.min(30, quantified.length * 10);
  const verbScore = Math.min(20, verbsUsed.length * 7);
  const impactScore = Math.round(completenessScore + quantScore + verbScore);

  let summary;
  if (missing.length > 0) {
    summary = `Missing: ${missing.join(", ")}. A complete STAR story needs all four parts to land in an interview or review.`;
  } else if (quantified.length === 0) {
    summary = "The story is complete, but the result has no numbers. Add one to make the impact concrete.";
  } else if (verbsUsed.length === 0) {
    summary = `The result has ${quantified.length} number${quantified.length === 1 ? "" : "s"}, but the action could use stronger verbs such as "led" or "built".`;
  } else {
    summary = `Strong story: ${verbsUsed.length} strong verb${verbsUsed.length === 1 ? "" : "s"} and ${quantified.length} number${quantified.length === 1 ? "" : "s"} in the result.`;
  }

  let grade;
  if (impactScore >= 85) grade = "A";
  else if (impactScore >= 70) grade = "A-";
  else if (impactScore >= 55) grade = "B";
  else if (impactScore >= 40) grade = "C";
  else grade = "D";

  return { hasContent: true, summary, impactScore: Math.min(100, impactScore), grade, quantified, verbsUsed };
}

export const storyText = (data = {}) => joinFilled(STEPS.map((s) => data[s.key]));
