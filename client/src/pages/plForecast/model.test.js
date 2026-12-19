import { test, expect } from "vitest";
import { analyzePl, defaultData, scenarioKey } from "./model";

test("moderate growth on 42,000 revenue and 22,000 costs", () => {
  const a = analyzePl(defaultData());
  expect(Math.round(a.annualRevenue)).toBe(1013592);
  expect(Math.round(a.ebitda)).toBe(667442);
  expect(a.margin).toBeCloseTo(65.85, 2);
  expect(a.months).toHaveLength(12);
});

test("conservative growth on 10,000/9,000 clears a 22% target", () => {
  const a = analyzePl({ revenueLines: [{ amount: 10000 }], expenseLines: [{ amount: 9000 }], scenario: "conservative", targetMargin: 22 });
  expect(a.margin).toBeCloseTo(24.16, 2);
  expect(a.health).toBe("High");
});

test("an unknown scenario grows at the moderate rate and reads as moderate", () => {
  expect(analyzePl({ ...defaultData(), scenario: "wild" }).annualRevenue).toBeCloseTo(analyzePl(defaultData()).annualRevenue);
  expect(scenarioKey({ scenario: "wild" })).toBe("moderate");
  expect(scenarioKey({ scenario: "toString" })).toBe("moderate");
  expect(scenarioKey({ scenario: "aggressive" })).toBe("aggressive");
});

test("odd amounts count as 0 and missing lists don't throw", () => {
  const a = analyzePl({ revenueLines: [{ amount: "" }, { amount: "1,000" }], expenseLines: null });
  expect(a.annualRevenue).toBe(0);
  expect(a.margin).toBe(0);
});
