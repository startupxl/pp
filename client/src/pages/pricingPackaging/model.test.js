import { test, expect } from "vitest";
import { analyzePricing } from "./model";
import { full } from "../../fixtures/pricing_packaging";

test("revenue per tier, total and the dominant tier", () => {
  const a = analyzePricing(full);
  expect(a.totalMrr).toBe(82800); // 28,800 + 36,000 + 18,000
  expect(a.totalArr).toBe(993600);
  expect(a.dominantTier.name).toBe("Team");
  expect(a.tierShare.map((t) => Math.round(t.sharePct))).toEqual([35, 43, 22]);
});

test("zero users gives $0, not NaN", () => {
  const a = analyzePricing({ tiers: [{ name: "Free", price: 0, users: "" }] });
  expect(a.totalArr).toBe(0);
  expect(a.tierShare[0].sharePct).toBe(0);
});
