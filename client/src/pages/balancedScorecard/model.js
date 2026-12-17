// Balanced scorecard: the page's existing samples, achievement rule and statuses.
export function sampleScorecard() {
  return {
    perspectives: [
      {
        id: "financial",
        name: "Financial",
        icon: "payments",
        kpis: [
          { id: "k1", label: "Revenue Growth", current: 1.2, target: 1.5, unit: "$M" },
          { id: "k2", label: "Net Profit Margin", current: 24, target: 20, unit: "%" },
          { id: "k3", label: "Cost Reduction Index", current: 92, target: 100, unit: "%" },
        ],
      },
      {
        id: "customer",
        name: "Customer",
        icon: "group",
        kpis: [
          { id: "k4", label: "Net Promoter Score", current: 74, target: 80, unit: "" },
          { id: "k5", label: "Customer Retention Rate", current: 98, target: 95, unit: "%" },
          { id: "k6", label: "Support Resolution Time", current: 2.4, target: 4.0, unit: "h", lowerIsBetter: true },
        ],
      },
      {
        id: "internal_process",
        name: "Internal Process",
        icon: "settings_suggest",
        kpis: [
          { id: "k7", label: "Cycle Time", current: 14, target: 10, unit: "d", lowerIsBetter: true },
          { id: "k8", label: "Quality Control (Error Rate)", current: 0.8, target: 0.5, unit: "%", lowerIsBetter: true },
          { id: "k9", label: "Unit Cost Efficiency", current: 104, target: 100, unit: "%" },
        ],
      },
      {
        id: "learning_growth",
        name: "Learning & Growth",
        icon: "psychology",
        kpis: [
          { id: "k10", label: "Talent Retention Rate", current: 82, target: 95, unit: "%" },
          { id: "k11", label: "Training Hours per FTE", current: 12, target: 40, unit: "h" },
          { id: "k12", label: "Strategic Skill Gap Closed", current: 22, target: 100, unit: "%" },
        ],
      },
    ],
  };
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function achievementFor(kpi) {
  const current = num(kpi?.current);
  const target = num(kpi?.target);
  if (target === 0) return 0;
  if (kpi.lowerIsBetter) return Math.min(150, (target / Math.max(current, 0.0001)) * 100);
  return Math.min(150, (current / target) * 100);
}

export function statusFor(avg) {
  if (avg >= 90) return { label: "On track", tone: "bg-success-tint text-success-ink" };
  if (avg >= 70) return { label: "At risk", tone: "bg-warn-tint text-warn" };
  return { label: "Critical", tone: "bg-flag-tint text-flag" };
}

export function analyzeScorecard(data) {
  const perspectives = (Array.isArray(data?.perspectives) ? data.perspectives : []).map((p) => {
    const kpis = (Array.isArray(p.kpis) ? p.kpis : []).map((k) => ({ ...k, achievement: achievementFor(k) }));
    // Only KPIs with a target count; an area with none has no score or status yet.
    const scored = kpis.filter((k) => num(k.target) !== 0);
    const avg = scored.length ? scored.reduce((s, k) => s + Math.min(k.achievement, 100), 0) / scored.length : null;
    return { ...p, kpis, avg, status: avg === null ? null : statusFor(avg) };
  });
  const rated = perspectives.filter((p) => p.avg !== null);
  const all = perspectives.flatMap((p) => p.kpis);
  const measured = all.filter((k) => num(k.target) !== 0);
  return {
    perspectives,
    overall: rated.length ? rated.reduce((s, p) => s + p.avg, 0) / rated.length : null,
    weakest: rated.reduce((w, p) => (w === null || p.avg < w.avg ? p : w), null),
    onTarget: measured.filter((k) => k.achievement >= 100).length,
    measured: measured.length,
    total: all.length,
  };
}
