import { test, expect } from "vitest";
import { analyzeCashFlow, defaultData, STATUS_TEXT } from "./model";

test("the default months run 27,800 → 17,900 with the old statuses", () => {
  const a = analyzeCashFlow(defaultData());
  expect(a.rows.map((r) => r.balance)).toEqual([27800, 26400, 13400, 17900]);
  expect(a.rows.map((r) => r.status)).toEqual(["Healthy", "Stable", "Stable", "Healthy"]);
  expect(a.lowCashRow).toBeUndefined();
});

test("a 15,000 floor flags October", () => {
  expect(analyzeCashFlow({ ...defaultData(), lowCashThreshold: 15000 }).lowCashRow.label).toBe("Oct");
});

test("a 10% cost rise lifts October's spending to 24,200", () => {
  expect(analyzeCashFlow({ ...defaultData(), costIncreasePct: 10 }).rows[2].outflow).toBeCloseTo(24200);
});

test("blank and odd values count as 0", () => {
  const a = analyzeCashFlow({ startingBalance: "", months: [{ label: "Jan", inflow: "", outflow: "abc" }], lowCashThreshold: "x" });
  expect(a.rows[0].balance).toBe(0);
  expect(Number.isNaN(a.endingBalance)).toBe(false);
  expect(Number.isNaN(a.minReserve)).toBe(false);
});

test("no spending means no run-out", () => {
  const a = analyzeCashFlow({ startingBalance: 1000, months: [{ label: "Jan", inflow: 500, outflow: 0 }] });
  expect(a.baseRunway).toBe(Infinity);
  expect(a.runwayImpactMonths).toBe(0);
});

test("a missing months list doesn't throw", () => {
  expect(analyzeCashFlow({ months: "nope" }).rows).toEqual([]);
});

test("statuses read as plain words", () => {
  expect(STATUS_TEXT).toEqual({ Healthy: "Healthy", Stable: "Spending more than earning", Alert: "Low cash" });
});
