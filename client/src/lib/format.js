import { num } from "./num";

/** $24,500 and -$1,200, in whole dollars. */
export const money = (n) => {
  const v = Math.round(num(n));
  return `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US")}`;
};

/** 52% or 1.0%; a dash when there's no number to show. */
export const pct = (n, digits = 0) => (typeof n === "number" && Number.isFinite(n) ? `${n.toFixed(digits)}%` : "—");
