import { test, expect } from "vitest";
import { analyzeCompliance, defaultData, URGENCIES } from "./model";

test("the defaults: 50% ready, 1 overdue", () => {
  const a = analyzeCompliance(defaultData());
  expect(a.readinessScore).toBe(50);
  expect(a.overdueCount).toBe(1);
  expect(a.totalDone).toBe(4);
  expect(a.totalItems).toBe(8);
});

test("a framework without items doesn't throw", () => {
  const a = analyzeCompliance({ frameworks: [{ name: "ISO" }, { items: [{ done: true }] }] });
  expect(a.withProgress.map((f) => f.total)).toEqual([0, 1]);
  expect(a.readinessScore).toBe(100);
});

test("urgency labels keep the stored spelling as values", () => {
  expect(URGENCIES.map((u) => u.value)).toEqual(["Overdue", "Next 7 Days", "Next Month", "Later"]);
  expect(URGENCIES.map((u) => u.label)).toEqual(["Overdue", "Next 7 days", "Next month", "Later"]);
});
