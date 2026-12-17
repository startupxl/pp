// Risk scoring: the page's existing severity bands and analysis.
// Missing likelihood/impact/mitigation count as 0 instead of NaN.
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function severityFor(score) {
  if (score >= 20) return { label: "Critical", tone: "bg-flag text-white" };
  if (score >= 12) return { label: "High", tone: "bg-flag-tint text-flag" };
  if (score >= 6) return { label: "Medium", tone: "bg-warn-tint text-warn" };
  return { label: "Low", tone: "bg-bg-soft text-ink-2" };
}

export function sampleRisks() {
  return [
    { id: "r1", description: "Cloud Infrastructure Latency", detail: "Scaling failure during Series B launch period.", likelihood: 4, impact: 5, mitigation: 85, owner: "David Chen", category: "Technical" },
    { id: "r2", description: "Key Customer Churn", detail: "Largest account renegotiating contract terms.", likelihood: 3, impact: 4, mitigation: 40, owner: "Sales Lead", category: "Commercial" },
  ];
}

export function analyzeRisk(data) {
  const risks = (Array.isArray(data?.risks) ? data.risks : []).map((r, index) => {
    const score = num(r?.likelihood) * num(r?.impact);
    return { ...r, index, score, severity: severityFor(score) };
  });
  const sorted = [...risks].sort((a, b) => b.score - a.score);
  const avgMitigation = risks.length ? risks.reduce((s, r) => s + num(r.mitigation), 0) / risks.length : 0;
  const byCategory = {};
  risks.forEach((r) => {
    const cat = r.category || "Uncategorized";
    byCategory[cat] = (byCategory[cat] || 0) + r.score;
  });
  const total = Object.values(byCategory).reduce((s, v) => s + v, 0);
  const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  return {
    risks,
    sorted,
    topRisk: sorted[0] || null,
    avgMitigation,
    topCategory: top?.[0],
    concentration: top && total > 0 ? Math.round((top[1] / total) * 100) : 0,
    criticalCount: risks.filter((r) => r.severity.label === "Critical").length,
  };
}
