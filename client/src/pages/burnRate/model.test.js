import { test, expect } from "vitest";
import { project, levers, runOutLabel } from "./model";
import { full, sparse } from "../../fixtures/burn_rate";

test("runway is cash divided by net burn when revenue is flat", () => {
  const p = project(full);
  expect(p.costs).toBe(54000);
  expect(p.revenue).toBe(12400);
  expect(p.netBurn).toBe(41600);
  expect(p.runwayMonths.toFixed(2)).toBe("14.18"); // 590000 / 41600
  expect(p.runOutMonthIndex).toBe(14);
});

test("the cash series starts at today's cash and has one point per month", () => {
  const p = project(full, 18);
  expect(p.series).toHaveLength(19);
  expect(p.series[0]).toBe(590000);
  expect(p.series[1]).toBe(590000 - 41600);
  expect(p.series.at(-1)).toBe(0); // never below zero on the chart
});

test("revenue growth lengthens the runway", () => {
  expect(project({ ...full, revenueGrowthPct: 4 }).runwayMonths).toBeGreaterThan(project(full).runwayMonths);
});

test("revenue at or above costs means no run-out", () => {
  const p = project({ ...full, monthlyRevenue: 60000 });
  expect(p.runwayMonths).toBe(Infinity);
  expect(p.runOutMonthIndex).toBeNull();
  expect(project(sparse).runwayMonths).toBe(Infinity);
});

test("costs with a missing or odd amount count as zero", () => {
  const p = project({ cashBalance: 100, fixedCosts: [{ label: "x" }, { label: "y", amount: "20" }], variableCosts: null });
  expect(p.costs).toBe(20);
  expect(p.runwayMonths).toBe(5);
});

test("levers are sorted by months gained and all gain something", () => {
  const out = levers(full);
  expect(out.length).toBeGreaterThan(2);
  expect(out.every((l) => l.gainMonths > 0)).toBe(true);
  for (let i = 1; i < out.length; i++) expect(out[i - 1].gainMonths).toBeGreaterThanOrEqual(out[i].gainMonths);
  expect(out.map((l) => l.label)).toContain("Drop Office rent"); // salaries are 70% of costs: cut, not dropped
  expect(out.map((l) => l.label)).not.toContain("Drop Salaries");
  expect(out.map((l) => l.label)).toContain("Cut Salaries by 10%");
  expect(out.map((l) => l.label)).toContain("Grow revenue 2% a month, not 0%");
});

test("no levers when not burning cash", () => {
  expect(levers(sparse)).toEqual([]);
});

test("runOutLabel names the month cash runs out", () => {
  const now = new Date(2026, 11, 17);
  expect(runOutLabel(14.18, now)).toBe("Feb 2028");
  expect(runOutLabel(Infinity, now)).toBeNull();
});
