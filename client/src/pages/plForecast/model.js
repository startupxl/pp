import { num } from "../../lib/num";

export function defaultData() {
  return {
    revenueLines: [{ id: "r1", label: "SaaS Subscriptions", amount: 42000 }],
    expenseLines: [{ id: "e1", label: "Staffing Costs", amount: 22000 }],
    scenario: "moderate",
    targetMargin: 22,
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const SCENARIOS = {
  conservative: { label: "Conservative", growth: 0.05, hint: "5% growth a month, profit first" },
  moderate: { label: "Moderate", growth: 0.12, hint: "12% a month, balanced" },
  aggressive: { label: "Aggressive", growth: 0.2, hint: "20% a month, growth first" },
};

/** The stored scenario when it's one we know, else "moderate" (for display only). */
export const scenarioKey = (data) => (typeof data?.scenario === "string" && Object.hasOwn(SCENARIOS, data.scenario) ? data.scenario : "moderate");

const list = (v) => (Array.isArray(v) ? v : []);

/** Twelve months from today's numbers. Costs grow at 0.4× the revenue rate, as before. */
export function analyzePl(data) {
  const revenueBase = list(data?.revenueLines).reduce((s, r) => s + num(r?.amount), 0);
  const expenseBase = list(data?.expenseLines).reduce((s, e) => s + num(e?.amount), 0);
  const growth = SCENARIOS[scenarioKey(data)].growth;

  const months = [];
  let revenue = revenueBase;
  let expense = expenseBase;
  for (let i = 0; i < 12; i++) {
    months.push({ revenue, expense, profit: revenue - expense });
    revenue *= 1 + growth;
    expense *= 1 + growth * 0.4;
  }

  const annualRevenue = months.reduce((s, m) => s + m.revenue, 0);
  const annualExpense = months.reduce((s, m) => s + m.expense, 0);
  const ebitda = annualRevenue - annualExpense;
  const margin = annualRevenue > 0 ? (ebitda / annualRevenue) * 100 : 0;
  const targetMargin = num(data?.targetMargin);

  let health = "Low";
  if (margin >= targetMargin) health = "High";
  else if (margin >= targetMargin * 0.6) health = "Moderate";

  const maxMonthly = Math.max(...months.map((m) => Math.max(m.revenue, m.expense)), 1);
  return { months, annualRevenue, annualExpense, ebitda, margin, health, maxMonthly, revenueBase, expenseBase, targetMargin };
}
