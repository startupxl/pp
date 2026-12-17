import { test, expect } from "vitest";
import { analyzeSystem, suggestLeveragePoint } from "./model";
import { full } from "../../fixtures/systems_thinking";

test("keeps the page's loop counts, lag, risk and hub", () => {
  const a = analyzeSystem(full.nodes, full.edges);
  expect(a).toMatchObject({ reinforcing: 2, balancing: 2, oscillationRisk: 50, stability: "Fluctuating", responseLagDays: 10.2 });
  expect(a.hub.label).toBe("Open tickets");
});

test("no connections means undetermined", () => {
  expect(analyzeSystem([], []).stability).toBe("Undetermined");
  expect(analyzeSystem(undefined, undefined).oscillationRisk).toBe(0);
});

test("the suggested leverage point targets the hub", () => {
  const p = suggestLeveragePoint(analyzeSystem(full.nodes, full.edges), 1);
  expect(p).toMatchObject({ id: "lp1", priority: "High", title: 'Rebalance around "Open tickets"', impact: 70 });
});
