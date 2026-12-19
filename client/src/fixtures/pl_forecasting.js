// A two-product SaaS planning next year's margin.
export const title = "Next 12 months P&L";
export const full = {
  revenueLines: [
    { id: "r1", label: "SaaS subscriptions", amount: 42000 },
    { id: "r2", label: "Onboarding services", amount: 6500 },
  ],
  expenseLines: [
    { id: "e1", label: "Salaries", amount: 22000 },
    { id: "e2", label: "Cloud hosting", amount: 3800 },
    { id: "e3", label: "Marketing", amount: 5200 },
  ],
  scenario: "conservative",
  targetMargin: 30,
};
export const sparse = {};
