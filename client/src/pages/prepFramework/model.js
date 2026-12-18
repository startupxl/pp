import { joinFilled } from "../../lib/text";

const txt = (v) => String(v ?? "");

export const STEPS = [
  { key: "point", letter: "P", label: "Your point", hint: "State what you want, clearly, in one sentence.", rows: 2 },
  { key: "reason", letter: "R", label: "The reason", hint: "Why does this matter? What is the core rationale?", rows: 3 },
  { key: "example", letter: "E", label: "An example", hint: "Give data, a case study or a specific scenario.", rows: 4 },
  { key: "reinforcePoint", letter: "P", label: "Your point again", hint: "Restate the point and say what you want people to do.", rows: 2 },
];

// Rule-based scoring, unchanged from the old page.
export function analyzePrep(data = {}) {
  const filled = STEPS.filter((s) => txt(data[s.key]).trim().length > 0);
  if (filled.length === 0) {
    return { hasContent: false, summary: "Write each part to get a credibility read.", credibility: 0, missing: STEPS.map((s) => s.label) };
  }
  const missing = STEPS.filter((s) => !txt(data[s.key]).trim()).map((s) => s.label);
  const evidenceText = `${txt(data.reason)} ${txt(data.example)}`;
  const digitMatches = evidenceText.match(/\d+(\.\d+)?%?/g) || [];
  const completenessScore = (filled.length / STEPS.length) * 60;
  const evidenceScore = Math.min(40, digitMatches.length * 10);
  const credibility = Math.round(completenessScore + evidenceScore);

  let summary;
  if (missing.length > 0) {
    summary = `Missing: ${missing.join(", ")}. Write all four parts for a persuasive, well-supported message.`;
  } else if (digitMatches.length === 0) {
    summary = "The structure is complete, but the reason and example have no numbers. Add one to raise credibility.";
  } else {
    summary = `Strong structure with ${digitMatches.length} number${digitMatches.length === 1 ? "" : "s"} to back it up. Ready to deliver.`;
  }
  return { hasContent: true, summary, credibility: Math.min(100, credibility), missing, digitCount: digitMatches.length };
}

export const shortVersion = (data = {}) => joinFilled(STEPS.map((s) => data[s.key]));
