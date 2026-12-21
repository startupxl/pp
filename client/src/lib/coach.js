import { numOrNull } from "./num";

// Coach suggestions are model output: check every value before it's saved.

/** A name or note from the coach. Anything that isn't text or a number becomes "". */
export const coachText = (v) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** A number from the coach. Missing: the fallback. Given but unreadable ("$25,000", "high"): null, so the page can turn the suggestion down. */
export function coachNumber(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  return typeof v === "object" ? null : numOrNull(v);
}
