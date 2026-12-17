// VRIO verdicts: the page's existing chain and summary, unchanged apart from sentence case.
export const DIMENSIONS = [
  { key: "valuable", label: "Valuable", question: "Does it help customers or cut costs?" },
  { key: "rare", label: "Rare", question: "Do few competitors have it?" },
  { key: "inimitable", label: "Hard to copy", question: "Would it be costly or slow to copy?" },
  { key: "organized", label: "Organised", question: "Are you set up to use it?" },
];

export function verdictFor(r) {
  if (!r?.valuable) return { label: "Competitive disadvantage", tone: "bad" };
  if (!r.rare) return { label: "Competitive parity", tone: "neutral" };
  if (!r.inimitable) return { label: "Temporary advantage", tone: "ok" };
  if (!r.organized) return { label: "Unused potential", tone: "warn" };
  return { label: "Sustained advantage", tone: "good" };
}

export function summarize(resources) {
  const list = Array.isArray(resources) ? resources : [];
  const scored = list.map((r) => ({ ...r, score: DIMENSIONS.filter((d) => r?.[d.key]).length, verdict: verdictFor(r) }));
  const of = (label) => scored.filter((r) => r.verdict.label === label);
  const sustained = of("Sustained advantage");
  const unused = of("Unused potential");
  const temporary = of("Temporary advantage");
  return {
    total: list.length,
    sustained: sustained.length,
    unused: unused.length,
    temporary: temporary.length,
    parityOrWorse: of("Competitive parity").length + of("Competitive disadvantage").length,
    healthScore: list.length ? Math.round((scored.reduce((s, r) => s + r.score, 0) / (list.length * 4)) * 100) : 0,
    protectionPick: sustained[0],
    gapPick: unused[0],
    recommendationPick: temporary[0],
  };
}
