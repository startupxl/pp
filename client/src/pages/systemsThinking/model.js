// Systems thinking: the page's existing loop analysis, unchanged.
export function analyzeSystem(nodesIn, edgesIn) {
  const nodes = Array.isArray(nodesIn) ? nodesIn : [];
  const edges = Array.isArray(edgesIn) ? edgesIn : [];
  const reinforcing = edges.filter((e) => e.loop !== "balancing").length;
  const balancing = edges.filter((e) => e.loop === "balancing").length;
  const flowCount = nodes.filter((n) => n.kind === "flow").length;

  const responseLagDays = Math.max(1, flowCount * 3.5 + edges.length * 0.8);

  const imbalance = reinforcing - balancing;
  const oscillationRisk = edges.length
    ? Math.min(97, Math.max(5, Math.round(50 + imbalance * 12)))
    : 0;

  let stability = "Stable";
  if (edges.length === 0) stability = "Undetermined";
  else if (oscillationRisk >= 70) stability = "Unstable";
  else if (oscillationRisk >= 40) stability = "Fluctuating";

  const degree = {};
  edges.forEach((e) => {
    degree[e.from] = (degree[e.from] || 0) + 1;
    degree[e.to] = (degree[e.to] || 0) + 1;
  });
  let hubId = null;
  let hubDegree = 0;
  Object.entries(degree).forEach(([id, count]) => {
    if (count > hubDegree) {
      hubDegree = count;
      hubId = id;
    }
  });
  const hub = nodes.find((n) => n.id === hubId);

  return { responseLagDays, oscillationRisk, stability, reinforcing, balancing, hub };
}


/** The page's existing suggestion, built from the analysis. */
export function suggestLeveragePoint(analysis, now = Date.now()) {
  return {
    id: `lp${now}`,
    priority: "High",
    title: analysis.hub ? `Rebalance around "${analysis.hub.label}"` : "Add a balancing loop",
    description: analysis.hub
      ? `"${analysis.hub.label}" has the most connections in the system. Add a balancing loop or a delay here to reduce the risk of swings.`
      : "Add a balancing loop to counter runaway reinforcing feedback.",
    impact: Math.min(95, 60 + analysis.oscillationRisk / 5),
  };
}
