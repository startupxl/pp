// The RACI page's rules, unchanged from the original page, plus a count of
// tasks without exactly one Accountable person.
export const ROLES = [
  { value: "R", short: "R", long: "Responsible: does the work" },
  { value: "A", short: "A", long: "Accountable: owns the result" },
  { value: "C", short: "C", long: "Consulted: asked before" },
  { value: "I", short: "I", long: "Informed: told after" },
  { value: "", short: "—", long: "No role" },
];

export function analyzeRaci(people, tasks) {
  const ps = Array.isArray(people) ? people : [];
  const ts = Array.isArray(tasks) ? tasks : [];
  if (ps.length === 0 || ts.length === 0) {
    return { hasContent: false, ambiguous: 0, ambiguityScore: 0, bottleneckMessage: "Add people and tasks to run a balance check.", loadByPerson: [] };
  }
  const total = ts.length;
  let ambiguous = 0;
  const accountableCount = {};
  const activeCount = {};
  ps.forEach((p) => {
    accountableCount[p.id] = 0;
    activeCount[p.id] = 0;
  });
  ts.forEach((t) => {
    const values = Object.values(t.assignments || {});
    if (values.filter((v) => v === "A").length !== 1) ambiguous += 1;
    ps.forEach((p) => {
      const v = (t.assignments || {})[p.id];
      if (v === "A") accountableCount[p.id] += 1;
      if (v === "R" || v === "A") activeCount[p.id] += 1;
    });
  });
  const ambiguityScore = Math.round((ambiguous / total) * 100);
  const loadByPerson = ps.map((p) => ({
    ...p,
    accountablePct: Math.round((accountableCount[p.id] / total) * 100),
    loadPct: Math.round((activeCount[p.id] / total) * 100),
  }));
  const bottleneck = [...loadByPerson].sort((a, b) => b.accountablePct - a.accountablePct)[0];
  const bottleneckMessage =
    bottleneck && bottleneck.accountablePct >= 50
      ? `${bottleneck.name} is Accountable for ${bottleneck.accountablePct}% of tasks. Consider delegating some ownership.`
      : "No single owner is overloaded. Accountability looks well spread.";
  return { hasContent: true, ambiguous, ambiguityScore, bottleneckMessage, loadByPerson };
}

/** Remove a person and their key from every task's assignments. */
export function removePerson(data, index) {
  const people = Array.isArray(data.people) ? data.people : [];
  const pid = people[index]?.id;
  return {
    ...data,
    people: people.filter((_, i) => i !== index),
    tasks: (Array.isArray(data.tasks) ? data.tasks : []).map((t) => {
      if (pid === undefined) return t;
      const { [pid]: _drop, ...rest } = t.assignments || {};
      return { ...t, assignments: rest };
    }),
  };
}
