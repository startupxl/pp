import { test, expect } from "vitest";
import { analyzeStrategy, quadrantForStrategy } from "./model";
import { full } from "../../fixtures/porter";

test("leans to differentiation when most words are on that side", () => {
  const a = analyzeStrategy(full.quadrants);
  expect(a.leaning).toBe("Differentiation");
  expect(a.leaningPct).toBe(75);
  expect(a.stuckInMiddle).toBe(false);
  expect(a.advice.some((t) => /niche/.test(t))).toBe(true);
});

test("leans to cost when most words are on that side", () => {
  const a = analyzeStrategy({ costLeadership: "scale buying power cheapest shipping lean ops", differentiation: "brand" });
  expect(a.leaning).toBe("Cost leadership");
  expect(a.leaningPct).toBe(87);
});

test("warns about being stuck in the middle when evenly split", () => {
  const a = analyzeStrategy({ costLeadership: "cheap fast", differentiation: "unique brand" });
  expect(a.stuckInMiddle).toBe(true);
  expect(a.advice[0]).toMatch(/stuck in the middle/);
});

test("an empty canvas has no lean", () => {
  expect(analyzeStrategy({})).toMatchObject({ hasContent: false, leaningPct: 50 });
});

test("competitor strategies map to quadrants", () => {
  expect(quadrantForStrategy("Cost Leader")).toBe("costLeadership");
  expect(quadrantForStrategy("Differentiated")).toBe("differentiation");
  expect(quadrantForStrategy("Unclear")).toBe(null);
});
