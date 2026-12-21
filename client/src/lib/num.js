/** A finite number, or 0 for blanks, text and anything else ("4,500,000" too). */
export const num = (v) => {
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** A finite number, or null when nothing usable was entered. */
export const numOrNull = (v) => {
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** A percentage kept between 0 and 100, decimals and all. */
export const clampPct = (v) => Math.min(100, Math.max(0, num(v)));

/** A whole number kept between lo and hi; blanks and text count as 0 first. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(num(v))));
