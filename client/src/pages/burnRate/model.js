// Runway maths for the Burn Rate page. Pure functions, computed in the browser.

const MAX_MONTHS = 240; // beyond 20 years the answer is "not running out"

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const sum = (list) => (Array.isArray(list) ? list : []).reduce((s, c) => s + num(c?.amount), 0);

function runway(cash, costs, revenue, growth) {
  let balance = cash;
  let rev = revenue;
  for (let m = 0; m < MAX_MONTHS; m++) {
    const burn = costs - rev;
    if (burn <= 0 && growth >= 0) return Infinity; // revenue covers costs and keeps growing
    if (burn > 0 && balance <= burn) return m + Math.max(0, balance) / burn;
    balance -= burn;
    rev *= 1 + growth;
  }
  return Infinity;
}

/**
 * Cash over the next `months` months and how long it lasts.
 * Revenue grows by `revenueGrowthPct` a month (default 0); costs stay flat.
 */
export function project(data, months = 18) {
  const cash = num(data?.cashBalance);
  const revenue = num(data?.monthlyRevenue);
  const growth = num(data?.revenueGrowthPct) / 100;
  const costs = sum(data?.fixedCosts) + sum(data?.variableCosts);
  const netBurn = costs - revenue;

  const series = [cash];
  let balance = cash;
  let rev = revenue;
  for (let m = 0; m < months; m++) {
    balance -= costs - rev;
    rev *= 1 + growth;
    series.push(Math.max(0, balance));
  }

  const runwayMonths = runway(cash, costs, revenue, growth);
  return {
    cash,
    costs,
    revenue,
    growthPct: growth * 100,
    netBurn,
    runwayMonths,
    runOutMonthIndex: Number.isFinite(runwayMonths) ? Math.floor(runwayMonths) : null,
    series,
  };
}

/** "Feb 2028": the month cash runs out, counted from `now`. */
export function runOutLabel(runwayMonths, now = new Date()) {
  if (!Number.isFinite(runwayMonths)) return null;
  const d = new Date(now.getFullYear(), now.getMonth() + Math.floor(runwayMonths), 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

const largest = (list) =>
  (Array.isArray(list) ? list : []).filter((c) => num(c?.amount) > 0).sort((a, b) => num(b.amount) - num(a.amount))[0];

/**
 * The changes that buy the most months, best first. Each: { label, gainMonths, data }
 * where `data` is the changed scenario (used to draw it on the chart).
 */
export function levers(data) {
  const base = project(data).runwayMonths;
  if (!Number.isFinite(base)) return [];
  const growth = num(data?.revenueGrowthPct);
  const fixed = Array.isArray(data?.fixedCosts) ? data.fixedCosts : [];
  const variable = Array.isArray(data?.variableCosts) ? data.variableCosts : [];
  const without = (list, item) => list.filter((c) => c !== item);
  const scaled = (list, item, f) => list.map((c) => (c === item ? { ...c, amount: num(c.amount) * f } : c));

  const candidates = [];
  if (num(data?.monthlyRevenue) > 0) {
    candidates.push({ label: `Grow revenue ${growth + 2}% a month, not ${growth}%`, data: { ...data, revenueGrowthPct: growth + 2 } });
  }
  // Dropping a cost outright is only realistic for a smaller line (rent, a tool),
  // not one that is most of the spend (salaries): those get the 10% cut below.
  const costs = sum(fixed) + sum(variable);
  const droppable = largest(fixed.filter((c) => num(c?.amount) <= costs * 0.25));
  if (droppable) candidates.push({ label: `Drop ${droppable.label || "this cost"}`, data: { ...data, fixedCosts: without(fixed, droppable) } });
  const bigVariable = largest(variable);
  if (bigVariable) {
    candidates.push({ label: `Cut ${bigVariable.label || "your largest variable cost"} by half`, data: { ...data, variableCosts: scaled(variable, bigVariable, 0.5) } });
  }
  for (const c of fixed) {
    if (num(c?.amount) > 0) candidates.push({ label: `Cut ${c.label || "this cost"} by 10%`, data: { ...data, fixedCosts: scaled(fixed, c, 0.9) } });
  }

  return candidates
    .map((c) => ({ ...c, gainMonths: project(c.data).runwayMonths - base }))
    .filter((c) => c.gainMonths > 0)
    .sort((a, b) => b.gainMonths - a.gainMonths);
}
