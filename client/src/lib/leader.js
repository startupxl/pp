/** The value that appears most often, at least twice and with no tie. Blanks are ignored; null when nothing leads. */
export function leader(values) {
  const counts = new Map();
  for (const v of values) if (v !== undefined && v !== null && v !== "") counts.set(v, (counts.get(v) || 0) + 1);
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return first && first[1] > 1 && first[1] !== second?.[1] ? first[0] : null;
}
