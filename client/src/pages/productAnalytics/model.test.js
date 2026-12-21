import { test, expect } from "vitest";
import { analyzeAnalytics, cellShade, defaultData, setRetention } from "./model";

test("the defaults give the same figures as before", () => {
  const a = analyzeAnalytics(defaultData());
  expect(a.northStarPct).toBeCloseTo(71.05, 2);
  expect(a.avgDau).toBeCloseTo(44.14, 2);
  expect(a.avgWk1Retention).toBeCloseTo(42.33, 2);
  expect(a.topFeature.name).toBe("Strategy generator");
  expect(a.laggingFeature.name).toBe("Custom workspaces");
  expect(a.weekCount).toBe(6);
});

test("odd values: no target, text numbers, missing lists", () => {
  expect(analyzeAnalytics({ northStar: { current: 5, target: 0 } }).northStarPct).toBe(0);
  expect(analyzeAnalytics({ northStar: { current: "2000", target: "4000" } }).northStarPct).toBe(50);
  expect(analyzeAnalytics({ northStar: { current: 9, target: 3 } }).northStarPct).toBe(100);
  const a = analyzeAnalytics({ cohorts: [{ label: "A" }, null, { retention: [100, "", 30] }] });
  expect([a.northStarPct, a.avgDau, a.avgWk1Retention, a.weekCount]).toEqual([0, null, null, 3]);
  expect(a.topFeature).toBeNull();
});

test("blank week 1 cells are skipped by the average, a real 0 counts", () => {
  const avg = (...week1) => analyzeAnalytics({ cohorts: week1.map((v) => ({ retention: [100, v] })) }).avgWk1Retention;
  expect(avg(40, "")).toBe(40);
  expect(avg(40, 0)).toBe(20);
  expect(avg("", "")).toBeNull();
});

test("a day with nothing entered is skipped by the average, a real 0 counts", () => {
  const avg = (...pcts) => analyzeAnalytics({ dailyActive: pcts.map((pct) => ({ pct })) }).avgDau;
  expect([avg(40, ""), avg(40, 0), avg("", "")]).toEqual([40, 20, null]);
});

test("setRetention pads with blanks, and drops blanks left at the end", () => {
  expect(setRetention([100, 40], 3, 30)).toEqual([100, 40, "", 30]);
  expect(setRetention([100, 40, "", 30], 3, "")).toEqual([100, 40]);
  expect(setRetention(undefined, 0, 100)).toEqual([100]);
});

test("cell shading steps up with retention and a blank has none", () => {
  expect([10, 25, 50, 75].map(cellShade)).toEqual(["bg-accent/10", "bg-accent/20", "bg-accent/30", "bg-accent/45"]);
  expect(cellShade("")).toBe("bg-bg");
});
