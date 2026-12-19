import { num, numOrNull } from "../../lib/num";

export function defaultData() {
  return {
    candidateName: "",
    roleName: "",
    criteria: [
      { id: "c1", label: "Technical Skills", weight: 40, rating: 3 },
      { id: "c2", label: "Cultural Fit", weight: 30, rating: 3 },
      { id: "c3", label: "Relevant Experience", weight: 30, rating: 3 },
    ],
    interviewers: [
      { id: "i1", name: "Jordan Smith", round: "Technical Round", score: 8.2, recommendation: "Strong Hire" },
      { id: "i2", name: "Elena Vance", round: "Culture & Values", score: 5.4, recommendation: "Hire" },
    ],
    notes: "",
    recommendation: "hire",
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const DECISIONS = [
  { value: "strong_hire", label: "Strong hire" },
  { value: "hire", label: "Hire" },
  { value: "no_hire", label: "No hire" },
];

export const CONSENSUS = {
  disagree: "They disagree by more than 2 points: talk it through before deciding.",
  agree: "They broadly agree.",
};

const list = (v) => (Array.isArray(v) ? v : []);

/** Weighted criteria score out of 10 (rated criteria only), interviewer average and spread. */
export function analyzeHiring(data) {
  const criteria = list(data?.criteria);
  // A criterion nobody has rated yet is left out, not counted as 0.
  const rated = criteria.filter((c) => numOrNull(c?.rating) !== null);
  const ratedWeight = rated.reduce((s, c) => s + num(c?.weight), 0) || 1;
  const weightedScore = (rated.reduce((s, c) => s + (num(c.rating) / 5) * num(c?.weight), 0) / ratedWeight) * 10;
  const interviewers = list(data?.interviewers);
  const scores = interviewers.map((i) => num(i?.score));
  const avgInterviewerScore = scores.length ? scores.reduce((s, x) => s + x, 0) / scores.length : 0;
  const scoreSpread = scores.length > 1 ? Math.max(...scores) - Math.min(...scores) : 0;
  const consensus = scoreSpread > 2 ? CONSENSUS.disagree : CONSENSUS.agree;
  return { weightedScore, avgInterviewerScore, consensus, scoreSpread, ratedCount: rated.length, totalWeight: criteria.reduce((s, c) => s + num(c?.weight), 0) };
}
