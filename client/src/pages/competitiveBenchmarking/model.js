// Competitive benchmarking: the page's existing defaults and gap analysis
// (a missing score counts as 3), plus a count of areas where you lead.
export function defaultBenchmark() {
  return {
    us: "Us",
    competitors: [
      { id: "comp1", name: "Competitor A" },
      { id: "comp2", name: "Competitor B" },
    ],
    axes: [
      { id: "pricing", label: "Pricing" },
      { id: "speed", label: "Speed" },
      { id: "depth", label: "Depth" },
      { id: "security", label: "Security" },
      { id: "support", label: "Support" },
      { id: "ux", label: "UX" },
    ],
    scores: {},
    features: [],
  };
}

export function scoreFor(scores, axisId, key) {
  const v = Number(scores?.[axisId]?.[key] ?? 3);
  return Number.isFinite(v) ? v : 3;
}

/** "us", a competitor id, or null when the top score is shared. */
export function leaderFor(data, axisId) {
  const keys = ["us", ...(data.competitors || []).map((c) => c.id)];
  const scored = keys.map((k) => [k, scoreFor(data.scores, axisId, k)]).sort((a, b) => b[1] - a[1]);
  if (scored.length < 2) return scored[0]?.[0] ?? null;
  return scored[0][1] > scored[1][1] ? scored[0][0] : null;
}

export function analyzeBenchmark(data) {
  const axes = Array.isArray(data.axes) ? data.axes : [];
  const competitors = Array.isArray(data.competitors) ? data.competitors : [];
  const features = Array.isArray(data.features) ? data.features : [];
  if (!axes.length) return { hasContent: false, leads: 0, summary: "Add areas and score yourself against competitors to see the gaps." };
  const deltas = axes.map((axis) => {
    const us = scoreFor(data.scores, axis.id, "us");
    const theirs = competitors.map((c) => scoreFor(data.scores, axis.id, c.id));
    const avgCompetitor = theirs.length ? theirs.reduce((a, b) => a + b, 0) / theirs.length : 0;
    return { axis, us, avgCompetitor, delta: us - avgCompetitor };
  });
  const biggestLead = [...deltas].sort((a, b) => b.delta - a.delta)[0];
  const biggestGap = [...deltas].sort((a, b) => a.delta - b.delta)[0];
  let summary =
    biggestLead.delta > 0.5
      ? `Your strongest lead is ${biggestLead.axis.label} (+${biggestLead.delta.toFixed(1)} against the competitor average). Lead with it in sales.`
      : "No area shows a clear lead over the competitor average yet. Sharpen what makes you different.";
  if (biggestGap.delta < -0.3) summary += ` Watch ${biggestGap.axis.label}: you trail by ${Math.abs(biggestGap.delta).toFixed(1)} points.`;
  return {
    hasContent: true,
    summary,
    leads: axes.filter((a) => leaderFor({ ...data, competitors }, a.id) === "us").length,
    avgDelta: Math.round((deltas.reduce((s, d) => s + d.delta, 0) / deltas.length) * 10) / 10,
    biggestLead,
    biggestGap,
    featureLeads: features.filter((f) => f.tier === "leader").length,
    featureGaps: features.filter((f) => f.tier === "gap").length,
  };
}
