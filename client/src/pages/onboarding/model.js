const list = (v) => (Array.isArray(v) ? v : []);

export function defaultData() {
  return {
    employeeName: "",
    phases: [
      {
        id: "p1",
        label: "Pre-boarding Essentials",
        tasks: [
          { id: "t1", label: "Equipment shipped", done: true },
          { id: "t2", label: "Accounts provisioned", done: true },
        ],
      },
      {
        id: "p2",
        label: "Week 1: Settling In",
        tasks: [
          { id: "t3", label: "Company Orientation & Culture Session", done: true },
          { id: "t4", label: "Meet your Onboarding Buddy", done: false },
          { id: "t5", label: "Access Setup: Core Tools", done: false },
        ],
      },
      {
        id: "p3",
        label: "Month 1: Deep Work & Impact",
        tasks: [
          { id: "t6", label: "Complete first project milestone", done: false },
          { id: "t7", label: "30-day check-in with manager", done: false },
        ],
      },
    ],
    contacts: [
      { id: "c1", name: "Jordan Smith", role: "Manager / Mentor" },
      { id: "c2", name: "Sarah Jenkins", role: "Onboarding Buddy" },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** Tasks done overall and per phase; the current phase is the first not finished. Same rules as before. */
export function analyzeOnboarding(data) {
  const phases = list(data?.phases);
  const phaseProgress = phases.map((p) => {
    const tasks = list(p?.tasks);
    const done = tasks.filter((t) => t?.done).length;
    return { ...p, done, total: tasks.length, pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
  });
  const taskCount = phaseProgress.reduce((s, p) => s + p.total, 0);
  const doneCount = phaseProgress.reduce((s, p) => s + p.done, 0);
  const overallProgress = taskCount ? Math.round((doneCount / taskCount) * 100) : 0;
  const currentPhase = phaseProgress.find((p) => p.pct < 100) || phaseProgress[phaseProgress.length - 1];
  return { overallProgress, phaseProgress, currentPhase, doneCount, taskCount };
}
