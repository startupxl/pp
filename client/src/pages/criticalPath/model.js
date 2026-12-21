import { num } from "../../lib/num";

// Critical path rules, unchanged from the original page (risk labels in plain words).
// Real Critical Path Method (CPM) calculation: forward pass (ES/EF), backward
// pass (LS/LF), and slack. Handles dependency cycles gracefully by falling
// back to 0 for any task that can't be resolved (rather than looping forever).
export function computeCPM(input) {
  const tasks = Array.isArray(input) ? input : [];
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const ES = {};
  const EF = {};
  const resolved = new Set();
  let changed = true;
  let guard = 0;

  while (resolved.size < tasks.length && changed && guard < tasks.length + 5) {
    changed = false;
    guard += 1;
    for (const t of tasks) {
      if (resolved.has(t.id)) continue;
      const deps = (t.dependencies || []).filter((d) => byId[d]);
      if (deps.every((d) => resolved.has(d))) {
        const es = deps.length ? Math.max(...deps.map((d) => EF[d])) : 0;
        ES[t.id] = es;
        EF[t.id] = es + num(t.duration);
        resolved.add(t.id);
        changed = true;
      }
    }
  }
  tasks.forEach((t) => {
    if (!resolved.has(t.id)) {
      ES[t.id] = 0;
      EF[t.id] = num(t.duration);
    }
  });

  const projectDuration = tasks.length ? Math.max(...tasks.map((t) => EF[t.id] || 0)) : 0;

  const successors = {};
  tasks.forEach((t) => {
    successors[t.id] = [];
  });
  tasks.forEach((t) => {
    (t.dependencies || []).forEach((d) => {
      if (successors[d]) successors[d].push(t.id);
    });
  });

  const LF = {};
  const LS = {};
  const resolved2 = new Set();
  changed = true;
  guard = 0;
  while (resolved2.size < tasks.length && changed && guard < tasks.length + 5) {
    changed = false;
    guard += 1;
    for (const t of tasks) {
      if (resolved2.has(t.id)) continue;
      const succs = successors[t.id];
      if (succs.every((s) => resolved2.has(s))) {
        const lf = succs.length ? Math.min(...succs.map((s) => LS[s])) : projectDuration;
        LF[t.id] = lf;
        LS[t.id] = lf - num(t.duration);
        resolved2.add(t.id);
        changed = true;
      }
    }
  }
  tasks.forEach((t) => {
    if (!resolved2.has(t.id)) {
      LF[t.id] = projectDuration;
      LS[t.id] = projectDuration - num(t.duration);
    }
  });

  const results = tasks
    .map((t) => {
      const slack = LS[t.id] - ES[t.id];
      return { ...t, es: ES[t.id], ef: EF[t.id], ls: LS[t.id], lf: LF[t.id], slack, critical: slack === 0 };
    })
    .sort((a, b) => a.es - b.es || a.ls - b.ls);

  const criticalCount = results.filter((r) => r.critical).length;
  const totalFloat = results.length ? Math.max(...results.map((r) => r.slack)) : 0;

  return { results, projectDuration, totalFloat, criticalCount, total: results.length };
}

export function riskFor(task) {
  if (task.critical) return { label: "High", tone: "bg-flag-tint text-flag" };
  if (task.slack <= 3) return { label: "Medium", tone: "bg-warn-tint text-warn" };
  return { label: "Low", tone: "bg-success-tint text-success-ink" };
}

/** Remove the task at `index` and drop it from every other task's dependencies. */
export function removeTask(tasks, index) {
  const tid = tasks[index]?.id;
  return tasks.filter((_, i) => i !== index).map((t) => ({ ...t, dependencies: (t.dependencies || []).filter((d) => d !== tid) }));
}
