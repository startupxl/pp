// Initiative workshop: the page's existing clarity score, jargon and bias checks, and pitch.
// Only change: fields that are not text count as empty instead of crashing.
export const JARGON_WORDS = [
  "synergy", "synergies", "leverage", "paradigm", "disruptive", "best-in-class", "cutting-edge",
  "holistic", "ecosystem", "value-add", "bandwidth", "circle back", "low-hanging fruit",
  "move the needle", "boil the ocean", "game-changer", "turnkey", "robust solution",
];
const ABSOLUTE_WORDS = ["always", "never", "guaranteed", "100% certain", "no one else", "best in the world", "impossible", "everyone agrees"];

function jargonHits(text) {
  const lower = text.toLowerCase();
  return JARGON_WORDS.filter((w) => lower.includes(w));
}

// Deterministic heuristic — no external LLM call.
export function analyzeInitiative(data = {}) {
  const str = (v) => (typeof v === "string" ? v : "");
  const what = str(data.what);
  const why = str(data.why);
  const how = str(data.how);
  const fields = [what, why, how];
  const filled = fields.filter((f) => f.trim().length > 0).length;

  if (filled === 0) {
    return {
      hasContent: false,
      clarity: 0,
      biasStatus: "Neutral",
      pitch: "",
      jargon: [],
    };
  }

  const combined = `${what} ${why} ${how}`;
  const jargon = jargonHits(combined);
  const digitMatches = combined.match(/\d+(\.\d+)?%?/g) || [];
  const absoluteHits = ABSOLUTE_WORDS.filter((w) => combined.toLowerCase().includes(w));

  const completeness = (filled / fields.length) * 55;
  const jargonPenalty = Math.min(25, jargon.length * 8);
  const evidenceBonus = Math.min(20, digitMatches.length * 7);
  const biasPenalty = Math.min(15, absoluteHits.length * 8);

  const clarity = Math.max(5, Math.min(99, Math.round(completeness - jargonPenalty + evidenceBonus - biasPenalty)));

  const biasStatus = absoluteHits.length > 0 ? "Flagged" : "Neutral";

  const pitch =
    filled === 3
      ? `We are building ${what.trim().replace(/\.$/, "")}. This is vital because ${why.trim().replace(/\.$/, "").toLowerCase()}. To achieve this, our immediate strategy focuses on ${how
          .trim()
          .replace(/\.$/, "")
          .toLowerCase()}.`
      : "";

  return { hasContent: true, clarity, biasStatus, pitch, jargon, absoluteHits, digitCount: digitMatches.length, filled };
}

