import { clamp, numOrNull } from "../../lib/num";
import { has, notes } from "../../lib/text";

export const PROOF_OPTIONS = [
  { value: "none", label: "No proof yet" },
  { value: "said", label: "They told us" },
  { value: "tried", label: "They tried it" },
  { value: "paid", label: "They paid for it" },
];
// People are kind when asked. Only what they did counts as proof.
const PROVEN = ["tried", "paid"];
const TOP = 4; // rated 4 or 5: a need that matters most

export const defaultData = () => ({ customer: "", needs: [], extras: [] });
export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** 1 to 5, or null when the need isn't rated (or the rating can't be read). */
export const rating = (v) => (numOrNull(v) === null || numOrNull(v) <= 0 ? null : clamp(v, 1, 5));

/** How much of what customers need the offer answers, and how much of that is proven. `index` is the stored position. */
export function analyzeOfferFit(data) {
  const needs = (Array.isArray(data?.needs) ? data.needs : [])
    .map((n, index) => ({ ...n, index, matters: rating(n?.matters), answered: has(n?.answer) }))
    .filter((n) => has(n.need));
  const top = needs.filter((n) => n.matters >= TOP);
  const counted = top.length ? top : needs;
  const answers = needs.filter((n) => n.answered);
  const unanswered = needs.filter((n) => !n.answered);
  // Only a rated need can be called the biggest.
  const gap = unanswered.filter((n) => n.matters !== null).reduce((best, n) => (!best || n.matters > best.matters ? n : best), null);
  return {
    needs,
    rated: needs.filter((n) => n.matters !== null).length,
    usesTop: top.length > 0,
    answered: counted.filter((n) => n.answered).length,
    total: counted.length,
    gap: gap && { need: String(gap.need).trim(), index: gap.index, matters: gap.matters },
    unanswered: unanswered.length,
    answers: answers.length,
    proven: answers.filter((n) => PROVEN.includes(n.proof)).length,
    extras: notes(data?.extras).filter(has),
  };
}
