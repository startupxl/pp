export const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

/** $600k, $1.2M */
export function shortMoney(n) {
  const v = Math.round(Number(n) || 0);
  if (Math.abs(v) >= 1e6) return `$${+(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e3) return `$${+(v / 1e3).toFixed(0)}k`;
  return `$${v}`;
}

export const months = (m) => (Number.isFinite(m) ? `${m.toFixed(1)} mo` : "No run-out");
