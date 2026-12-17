// Mockup sample: costs total 54,000 a month, so runway is about 14.2 months.
export const full = {
  cashBalance: 590000,
  monthlyRevenue: 12400,
  fixedCosts: [
    { id: "f1", label: "Salaries", amount: 38000 },
    { id: "f2", label: "Office rent", amount: 4500 },
    { id: "f3", label: "Software", amount: 2100 },
  ],
  variableCosts: [
    { id: "v1", label: "Ads", amount: 6400 },
    { id: "v2", label: "Contractors", amount: 1900 },
    { id: "v3", label: "Payment fees", amount: 1100 },
  ],
};

// An old document: only cash filled in, no cost lists.
export const sparse = { cashBalance: 1000 };
