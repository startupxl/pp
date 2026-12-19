import { test, expect } from "vitest";
import { analyzeHealth, defaultData, healthTier } from "./model";

test("the defaults: average 61, $45,000 at risk, $23,000 expansion, $107,500 renewals", () => {
  const a = analyzeHealth(defaultData());
  expect(a.avgScore).toBe(61);
  expect(a.criticalArr).toBe(45000);
  expect(a.expansionTotal).toBe(23000);
  expect(a.renewalTotal).toBe(107500);
  expect(a.critical.map((c) => c.name)).toEqual(["Nexus Cloud Corp"]);
});

test("a blank score is 'not scored': skipped from the average and never critical", () => {
  const a = analyzeHealth({ accounts: [{ score: "", arr: 9000 }, { score: 80 }] });
  expect(a.avgScore).toBe(80);
  expect(a.criticalArr).toBe(0);
  expect(healthTier("")).toBe("Not scored");
});

test("tiers: 70+ stable, 40+ at risk, below critical", () => {
  expect([healthTier(70), healthTier(40), healthTier(39), healthTier("12")]).toEqual(["Stable", "At risk", "Critical", "Critical"]);
});

test("missing amounts count as 0 instead of NaN", () => {
  const a = analyzeHealth({ accounts: [{ score: 10 }], renewals: [{}], expansions: [{ amount: "x" }] });
  expect(a.criticalArr).toBe(0);
  expect(a.renewalTotal).toBe(0);
  expect(a.expansionTotal).toBe(0);
});
