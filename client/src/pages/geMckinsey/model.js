// GE-McKinsey: the page's existing buckets. Stored x/y are screen positions
// (x 0 = strong, left; y 0 = attractive, top).
export const ZONES = {
  invest: { label: "Invest / grow", advice: (n) => `Attractive market and a strong position. Put investment behind ${n}.` },
  selectivity: { label: "Selective", advice: (n) => `Mixed signals for ${n}. Invest selectively and watch before committing more.` },
  harvest: { label: "Harvest / divest", advice: (n) => `Weak position or a declining market for ${n}. Spend little and take the cash.` },
};
export const ORDER = ["invest", "selectivity", "harvest"];

export function classify(x, y) {
  const row = Math.min(2, Math.floor((Number(y) || 0) / 33.34));
  const col = Math.min(2, Math.floor((Number(x) || 0) / 33.34));
  const sum = row + col;
  if (sum <= 1) return "invest";
  if (sum === 2) return "selectivity";
  return "harvest";
}

export function revenueShares(bubbles) {
  const list = Array.isArray(bubbles) ? bubbles : [];
  const by = { invest: 0, selectivity: 0, harvest: 0 };
  list.forEach((b) => (by[classify(b.x, b.y)] += Number(b.revenue) || 0));
  const total = by.invest + by.selectivity + by.harvest;
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return { total, invest: pct(by.invest), selectivity: pct(by.selectivity), harvest: pct(by.harvest) };
}

/** Plot space: right = stronger, up = more attractive. */
export const toPlot = (b) => ({ x: 100 - (Number(b.x) || 0), y: 100 - (Number(b.y) || 0) });
export const fromPlot = (p) => ({ x: 100 - p.x, y: 100 - p.y });

export function formatRevenue(revenue) {
  const rev = Number(revenue) || 0;
  return rev >= 1000 ? `$${(rev / 1000).toFixed(1)}M` : `$${rev}K`;
}
