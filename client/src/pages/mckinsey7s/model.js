// McKinsey 7S: the page's existing completeness score and tiers, counted over
// all seven elements (older documents may lack some).
export const ELEMENTS = [
  { key: "strategy", label: "Strategy", icon: "map", hard: true, question: "What's the plan to win, and what will you stop doing?" },
  { key: "structure", label: "Structure", icon: "account_tree", hard: true, question: "Who reports to whom, and where are decisions made?" },
  { key: "systems", label: "Systems", icon: "settings_input_component", hard: true, question: "Which processes and tools run the work day to day?" },
  { key: "shared_values", label: "Shared values", icon: "diversity_3", hard: false, question: "What do people actually act on when no one is watching?" },
  { key: "style", label: "Style", icon: "palette", hard: false, question: "How do leaders behave and make decisions?" },
  { key: "staff", label: "Staff", icon: "groups", hard: false, question: "Do you have the right people in the right roles?" },
  { key: "skills", label: "Skills", icon: "bolt", hard: false, question: "What is the organisation good at, and what's missing?" },
];

export function sample7s() {
  return { elements: ELEMENTS.map((e) => ({ key: e.key, assessment: "", complete: false })) };
}

/** All seven, merged with what's stored; `index` is the stored position or -1. */
export function elementsFor(data) {
  const stored = Array.isArray(data?.elements) ? data.elements : [];
  return ELEMENTS.map((m) => {
    const index = stored.findIndex((e) => e?.key === m.key);
    const e = index >= 0 ? stored[index] : {};
    return { ...m, index, assessment: typeof e.assessment === "string" ? e.assessment : "", complete: Boolean(e.complete) };
  });
}

export function analyze7s(data) {
  const list = elementsFor(data);
  const complete = list.filter((e) => e.complete).length;
  const harmony = Math.round((complete / list.length) * 100);
  let tier = "Fragmented";
  if (harmony >= 85) tier = "Fully aligned";
  else if (harmony >= 50) tier = "Emerging alignment";
  return {
    complete,
    harmony,
    hardComplete: list.filter((e) => e.hard && e.complete).length,
    softComplete: list.filter((e) => !e.hard && e.complete).length,
    gaps: list.filter((e) => !e.complete).map((e) => e.label),
    tier,
  };
}
