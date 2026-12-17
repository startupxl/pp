// GTM: the page's existing funnel conversion and checklist counts. The biggest
// drop is picked among stages that have a conversion (the old reduce could
// stick on a stage with none).
export function sampleGtm() {
  return {
    funnelStages: [
      { id: "leads", label: "Leads", count: 2450 },
      { id: "mql", label: "MQLs", count: 446 },
      { id: "sql", label: "SQLs", count: 109 },
      { id: "opp", label: "Opportunities", count: 46 },
      { id: "closed", label: "Closed Won", count: 14 },
    ],
    checklist: [
      { id: "c1", label: "Define ICP Parameters", status: "done", progress: 100 },
      { id: "c2", label: "Map Buyer Personas", status: "in_progress", progress: 65 },
      { id: "c3", label: "Sales Script Iteration", status: "pending", progress: 0 },
      { id: "c4", label: "Setup Lead Scoring v2", status: "pending", progress: 0 },
    ],
    icps: [],
  };
}

export const STATUS = {
  pending: { label: "Not started", next: "in_progress" },
  in_progress: { label: "In progress", next: "done" },
  done: { label: "Done", next: "pending" },
};

export function analyzeGtm(data) {
  const stages = Array.isArray(data?.funnelStages) ? data.funnelStages : [];
  const checklist = Array.isArray(data?.checklist) ? data.checklist : [];
  const withConversion = stages.map((s, i) => {
    const prev = stages[i - 1];
    const conversion = prev && Number(prev.count) > 0 ? (Number(s.count) / Number(prev.count)) * 100 : null;
    return { ...s, index: i, from: prev, conversion: conversion === null || !Number.isFinite(conversion) ? null : conversion };
  });
  const bottleneck = withConversion.slice(1).filter((s) => s.conversion !== null).reduce((w, s) => (w === null || s.conversion < w.conversion ? s : w), null);
  const first = Number(stages[0]?.count) || 0;
  const overallConversion = stages.length && first > 0 ? ((Number(stages.at(-1).count) || 0) / first) * 100 : 0;
  return { withConversion, bottleneck, overallConversion, checklistDone: checklist.filter((c) => c.status === "done").length, checklistTotal: checklist.length };
}
