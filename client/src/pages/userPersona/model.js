import { has } from "../../lib/text";

export function defaultData() {
  return { name: "", role: "", ageRange: "", location: "", keyConcern: "", motivations: [], dayInLife: [], painPoints: [], quote: "" };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

const ANGLES = [
  { words: ["time", "overwhelm", "busy"], angle: "Automate or batch it so it costs them no extra time." },
  { words: ["cost", "budget", "expensive"], angle: "Show a clear, fast return on what they spend." },
  { words: ["trust", "risk", "fear", "worried", "anxious"], angle: "De-risk with proof: case studies, guarantees or a low-commitment trial." },
  { words: ["complex", "confus", "overload"], angle: "Make it simpler: hide advanced options until they need them." },
];
const DEFAULT_ANGLE = "Remove this friction directly in the core workflow.";

/** Completeness out of 100 and a way to win them for each pain point. Same weights and keywords as before. */
export function analyzePersona(data) {
  const fields = [data?.name, data?.role, data?.keyConcern, data?.quote];
  const filled = fields.filter(has).length;
  const completeness = Math.round(
    (filled / fields.length) * 40 +
      Math.min(20, list(data?.motivations).length * 7) +
      Math.min(20, list(data?.dayInLife).length * 5) +
      Math.min(20, list(data?.painPoints).length * 7)
  );
  const strategies = list(data?.painPoints).map((p) => {
    const pain = String(p ?? "");
    const lower = pain.toLowerCase();
    const hit = ANGLES.find((a) => a.words.some((w) => lower.includes(w)));
    return { pain, angle: hit ? hit.angle : DEFAULT_ANGLE };
  });
  return { completeness: Math.min(100, completeness), strategies };
}

/** What's still blank, in plain words. */
export function missingParts(data) {
  const parts = [
    ["name", has(data?.name)],
    ["role", has(data?.role)],
    ["key concern", has(data?.keyConcern)],
    ["quote", has(data?.quote)],
    ["motivations", list(data?.motivations).length > 0],
    ["a day in the life", list(data?.dayInLife).length > 0],
    ["pain points", list(data?.painPoints).length > 0],
  ];
  return parts.filter(([, ok]) => !ok).map(([label]) => label);
}
