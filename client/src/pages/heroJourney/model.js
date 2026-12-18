const txt = (v) => String(v ?? "");

export function defaultStages() {
  return [
    { id: "ordinary_world", label: "Ordinary World", prompt: "What did life/the market look like before the problem?", text: "" },
    { id: "call_to_adventure", label: "Call to Adventure", prompt: "What triggered the need for change?", text: "" },
    { id: "refusal", label: "Refusal of the Call", prompt: "Why didn't an obvious solution already exist?", text: "" },
    { id: "mentor", label: "Meeting the Mentor", prompt: "What insight, advisor, or data unlocked the path forward?", text: "" },
    { id: "threshold", label: "Crossing the Threshold", prompt: "What was the first bold move / launch?", text: "" },
    { id: "trials", label: "Tests, Allies, Enemies", prompt: "What obstacles and competitors did you face?", text: "" },
    { id: "ordeal", label: "The Ordeal", prompt: "What was the make-or-break moment?", text: "" },
    { id: "reward", label: "Reward", prompt: "What did you win or learn from the ordeal?", text: "" },
    { id: "return", label: "The Return / New World", prompt: "What does the world look like now, and what's next?", text: "" },
  ];
}

// Rule-based progress, unchanged from the old page (safe for a missing text).
export function analyzeJourney(data = {}) {
  const stages = Array.isArray(data.stages) ? data.stages : [];
  const filled = stages.filter((s) => txt(s?.text).trim().length > 0);
  const pct = stages.length ? Math.round((filled.length / stages.length) * 100) : 0;
  const nextGap = stages.find((s) => txt(s?.text).trim().length === 0);
  return { pct, filledCount: filled.length, total: stages.length, nextGap };
}

/** The three acts, by position: stages 1–3, 4–7, then the rest. */
export const ACTS = [
  { key: "act1", label: "Act 1: Setting out", from: 0, to: 3 },
  { key: "act2", label: "Act 2: The trials", from: 3, to: 7 },
  { key: "act3", label: "Act 3: The return", from: 7, to: Infinity },
];

export const actsFor = (stages) =>
  ACTS.map((a) => ({
    key: a.key,
    label: a.label,
    stages: (Array.isArray(stages) ? stages : []).map((stage, index) => ({ stage, index })).filter(({ index }) => index >= a.from && index < a.to),
  }));
