// Three Horizons: horizon from x (left = now), the page's existing thirds and 70/20/10 targets.
export const HORIZONS = {
  h1: { label: "Horizon 1: Current core", short: "current core", target: 70, low: "Make sure today's business is funded.", high: "Little is being built for later." },
  h2: { label: "Horizon 2: Growth ventures", short: "growth ventures", target: 20, low: "Next year's revenue needs them.", high: "Check the core still gets enough." },
  h3: { label: "Horizon 3: Future options", short: "future options", target: 10, low: "Nothing is set up for the long run.", high: "Long bets are crowding out today." },
};
export const KEYS = ["h1", "h2", "h3"];
export const CENTER = { h1: 16, h2: 50, h3: 84 };

export function classify(x) {
  const v = Number(x) || 0;
  if (v < 33.34) return "h1";
  if (v < 66.67) return "h2";
  return "h3";
}

export function mix(initiatives) {
  const list = Array.isArray(initiatives) ? initiatives : [];
  const counts = { h1: 0, h2: 0, h3: 0 };
  list.forEach((i) => (counts[classify(i?.x)] += 1));
  const pct = (k) => (list.length ? Math.round((counts[k] / list.length) * 100) : 0);
  return { total: list.length, h1: pct("h1"), h2: pct("h2"), h3: pct("h3") };
}

export function readMix(m) {
  if (!m.total) return "Add initiatives to see your mix.";
  const worst = KEYS.map((k) => ({ k, d: m[k] - HORIZONS[k].target })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  if (Math.abs(worst.d) <= 5) return "Your mix matches 70/20/10.";
  const h = HORIZONS[worst.k];
  return `Too ${worst.d < 0 ? "little" : "much"} in your ${h.short} (${m[worst.k]}% against ${h.target}%). ${worst.d < 0 ? h.low : h.high}`;
}
