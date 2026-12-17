import { test, expect } from "vitest";
import { computeEconomics } from "./model";

test("computes LTV, CAC, ratio and status with the page's formulas", () => {
  const e = computeEconomics({ aov: 100, churnPct: 5, monthlySpend: 10000, newCustomers: 50 });
  expect(e).toMatchObject({ ltv: 2000, cac: 200, ratio: 10, status: "Excellent", paybackMonths: 2 });
  expect(Math.round(e.retentionDelta)).toBe(500);
});

test("status bands at 5, 3 and 2", () => {
  const at = (ratio) => computeEconomics({ aov: 100, churnPct: 10, monthlySpend: (1000 / ratio) * 10, newCustomers: 10 }).status;
  expect(at(5)).toBe("Excellent");
  expect(at(3)).toBe("Healthy");
  expect(at(2)).toBe("Moderate");
  expect(at(1.5)).toBe("At risk");
});

test("zero churn uses 100 months of revenue; zero customers counts as one", () => {
  expect(computeEconomics({ aov: 50, churnPct: 0, monthlySpend: 100, newCustomers: 0 })).toMatchObject({ ltv: 5000, cac: 100, noCustomers: true });
});

test("no order value means no payback rather than Infinity", () => {
  expect(computeEconomics({}).paybackMonths).toBe(null);
});
