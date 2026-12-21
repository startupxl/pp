import { clamp, numOrNull } from "../../lib/num";

export const MOVES = { drop: "Drop", cut: "Cut back", keep: "Keep", raise: "Raise", add: "Add" };
export const MAX_RIVALS = 3;
export const APART = 3; // points from every rival before buyers would notice

export const defaultData = () => ({ rivals: [], factors: [] });
export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

/** A whole number from 0 (not offered) to 10, or null when nobody scored it. */
export const score = (v) => (numOrNull(v) === null ? null : clamp(v, 0, 10));

/**
 * The move, worked out from today's score and the planned one so the two can't
 * disagree. A blank plan keeps things as they are. null until you've scored yourself.
 */
export function moveFor(you, plan) {
  const now = score(you);
  if (now === null) return null;
  const next = score(plan) ?? now;
  if (next === now) return "keep";
  if (next === 0) return "drop";
  if (now === 0) return "add";
  return next < now ? "cut" : "raise";
}

/** The moves that make sense from a score: you can't cut 0 or raise 10. */
export function movesFor(you) {
  const now = score(you);
  if (now === null) return [];
  if (now === 0) return ["keep", "add"];
  return ["drop", ...(now > 1 ? ["cut"] : []), "keep", ...(now < 10 ? ["raise"] : [])];
}

/** A starting planned score for a move, for the person to adjust. */
export function planFor(move, you) {
  const now = score(you) ?? 0;
  return { drop: 0, cut: Math.round(now / 2), keep: "", raise: Math.min(10, now + 3), add: 7 }[move];
}

/** Removes a rival and its score from every factor. */
export const removeRival = (data, index) => ({
  ...data,
  rivals: list(data.rivals).filter((_, i) => i !== index),
  factors: list(data.factors).map((f) => ({ ...f, rivals: list(f?.rivals).filter((_, i) => i !== index) })),
});

/** Where you stand apart from every scored rival, today and in your plan, and whether anything pays for it. */
export function analyzeMarketGap(data) {
  const rivals = list(data?.rivals).map(str);
  const factors = list(data?.factors).map((f, index) => {
    const you = score(f?.you);
    const plan = you === null ? null : score(f?.plan) ?? you;
    const theirs = rivals.map((_, i) => score(list(f?.rivals)[i]));
    const scoredRivals = theirs.filter((s) => s !== null);
    const apart = (mine) => mine !== null && scoredRivals.length > 0 && scoredRivals.every((s) => Math.abs(mine - s) >= APART);
    return {
      name: str(f?.name).trim(),
      index,
      you,
      plan,
      rivals: theirs,
      scored: you !== null && scoredRivals.length > 0,
      move: moveFor(f?.you, f?.plan),
      apartToday: apart(you),
      apartPlan: apart(plan),
    };
  });
  const named = (...moves) => factors.filter((f) => moves.includes(f.move)).map((f) => f.name || `Factor ${f.index + 1}`);
  const more = named("raise", "add");
  const less = named("drop", "cut");
  const scored = factors.filter((f) => f.scored).length;
  return {
    factors,
    rivals,
    scored,
    unscored: factors.length - scored,
    apartToday: factors.filter((f) => f.apartToday).length,
    apartPlan: factors.filter((f) => f.apartPlan).length,
    more,
    less,
    warning: more.length && !less.length ? "only-adding" : less.length && !more.length ? "only-cutting" : null,
  };
}
