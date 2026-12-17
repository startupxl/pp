import { test, expect } from "vitest";
import { analyzeBenchmark, leaderFor, scoreFor } from "./model";
import { full } from "../../fixtures/competitive_benchmarking";

test("counts areas where you beat every competitor and names the biggest gap", () => {
  const a = analyzeBenchmark(full);
  expect(a.leads).toBe(2); // pricing, ux
  expect(a.biggestGap.axis.label).toBe("Support");
  expect(a.biggestGap.delta).toBe(-1.5);
  expect(a.biggestLead.axis.label).toBe("Pricing");
  expect(a.featureLeads).toBe(1);
  expect(a.featureGaps).toBe(1);
});

test("a missing score counts as 3, as the page does today", () => {
  expect(scoreFor({}, "pricing", "us")).toBe(3);
});

test("leaderFor names the top scorer on an axis, or nobody on a tie", () => {
  expect(leaderFor(full, "pricing")).toBe("us");
  expect(leaderFor(full, "speed")).toBe("comp2");
  expect(leaderFor(full, "security")).toBe(null);
});

test("no axes means no analysis", () => {
  expect(analyzeBenchmark({ axes: [], competitors: [], scores: {}, features: [] }).hasContent).toBe(false);
});
