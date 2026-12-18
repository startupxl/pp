/** Text helpers shared by the writing frameworks. */
export const has = (v) => String(v ?? "").trim().length > 0;

/** Add text after what's there, with a blank line between; never overwrites. */
export function appendText(existing, add) {
  const before = String(existing ?? "");
  return has(before) ? `${before}\n\n${add}` : String(add);
}

/** Join the non-blank values. */
export const joinFilled = (values, sep = " ") => values.filter(has).map((v) => String(v).trim()).join(sep);
