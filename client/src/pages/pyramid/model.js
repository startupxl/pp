const arr = (v) => (Array.isArray(v) ? v : []);
const txt = (v) => String(v ?? "");
const hasEvidence = (a) => arr(a?.evidence).some((e) => txt(e?.text).trim());

export const defaultArguments = () => [
  { id: "a1", label: "Market Opportunity", text: "", evidence: [] },
  { id: "a2", label: "Competitive Advantage", text: "", evidence: [] },
  { id: "a3", label: "Financial Feasibility", text: "", evidence: [] },
];

/** In memory only: the three starter arguments when the field is missing. */
export const withDefaults = (stored = {}) => ({ answer: "", ...stored, arguments: Array.isArray(stored.arguments) ? stored.arguments : defaultArguments() });

// Rule-based checks, unchanged from the old page (safe for a missing evidence array).
export function computeAudit(data = {}) {
  const args = arr(data.arguments);
  const texts = args.map((a) => txt(a?.text).trim().toLowerCase()).filter(Boolean);
  const mutuallyExclusive = new Set(texts).size === texts.length;
  const filledArgs = args.filter((a) => txt(a?.text).trim());
  const collectivelyExhaustive = filledArgs.length >= 3;
  const hierarchicalGrouping = args.every((a) => !txt(a?.text).trim() || hasEvidence(a));
  const gapCount = args.length - filledArgs.length;
  return { mutuallyExclusive, collectivelyExhaustive, hierarchicalGrouping, gapCount };
}

export function computeReadiness(data = {}) {
  const args = arr(data.arguments);
  let score = txt(data.answer).trim() ? 25 : 0;
  const perArg = 75 / Math.max(args.length, 1);
  args.forEach((a) => {
    if (txt(a?.text).trim()) score += perArg * 0.5;
    if (hasEvidence(a)) score += perArg * 0.5;
  });
  return Math.round(Math.min(100, score));
}
