// Core competency tiers: the page's existing rules, in sentence case.
export const CRITERIA = [
  { key: "valuable", label: "Customers value it", hint: "It cuts costs or adds value customers notice." },
  { key: "unique", label: "Hard to copy", hint: "Rare and difficult for rivals to replicate." },
  { key: "extendable", label: "Opens new markets", hint: "It applies across many markets or products." },
];

export const TIERS = ["Core competency", "Strong asset", "Developing"];

export function scoreOf(c) {
  return CRITERIA.filter((k) => c?.[k.key]).length;
}

export function tierFor(c) {
  const score = scoreOf(c);
  if (score === 3) return { label: "Core competency", tone: "core" };
  if (score === 2) return { label: "Strong asset", tone: "strong" };
  return { label: "Developing", tone: "dev" };
}

export function analyze(competencies) {
  const list = Array.isArray(competencies) ? competencies : [];
  const core = list.filter((c) => scoreOf(c) === 3);
  const strongest = [...list].sort((a, b) => scoreOf(b) - scoreOf(a))[0];
  let recommendation = "Add the capabilities you think set you apart to get a read on your moat.";
  if (core.length) recommendation = `“${core[0].name}” is a true core competency. Put R&D and protection (patents, exclusive deals) behind it first.`;
  else if (strongest && scoreOf(strongest) === 2) recommendation = `“${strongest.name}” is missing one criterion. Closing that gap would make it a core competency.`;
  else if (list.length) recommendation = "Nothing scores on more than one criterion yet. Deepen your strongest capability rather than adding new ones.";
  return {
    core,
    corePct: list.length ? Math.round((core.length / list.length) * 100) : 0,
    developing: list.filter((c) => scoreOf(c) <= 1).length,
    recommendation,
  };
}
