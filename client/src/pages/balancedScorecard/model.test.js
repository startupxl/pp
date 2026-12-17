import { test, expect } from "vitest";
import { achievementFor, analyzeScorecard, statusFor } from "./model";
import { full } from "../../fixtures/balanced_scorecard";

test("achievement keeps the page's rules, including lower-is-better and a 150 cap", () => {
  expect(achievementFor({ current: 4.1, target: 4 })).toBeCloseTo(102.5);
  expect(achievementFor({ current: 6, target: 3, lowerIsBetter: true })).toBe(50);
  expect(achievementFor({ current: 20, target: 0 })).toBe(0);
  expect(achievementFor({ current: 10, target: 1 })).toBe(150);
});

test("statuses in sentence case", () => {
  expect(statusFor(95).label).toBe("On track");
  expect(statusFor(75).label).toBe("At risk");
  expect(statusFor(10).label).toBe("Critical");
});

test("counts KPIs on target and names the weakest perspective", () => {
  const a = analyzeScorecard(full);
  expect(a.onTarget).toBe(2);
  expect(a.measured).toBe(5); // the KPI with target 0 isn't counted
  expect(a.total).toBe(6);
  // Learning & Growth has no target yet, so it is left out of the weakest-area pick.
  expect(a.weakest.name).toBe("Customer");
  expect(a.perspectives[3].status).toBeNull();
});

test("a new scorecard with no targets gets no statuses, overall or weakest area", async () => {
  const { TOOL_CONFIG } = await import("../../startTool");
  const a = analyzeScorecard(TOOL_CONFIG.balanced_scorecard.buildData());
  expect(a.perspectives.map((p) => p.status)).toEqual([null, null, null, null]);
  expect(a.weakest).toBeNull();
  expect(a.overall).toBeNull();
});
