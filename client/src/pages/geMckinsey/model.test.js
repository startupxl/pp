import { test, expect } from "vitest";
import { classify, revenueShares, toPlot, fromPlot, formatRevenue } from "./model";
import { full } from "../../fixtures/ge_mckinsey";

test("classify keeps the page's diagonal buckets", () => {
  expect(classify(10, 10)).toBe("invest");
  expect(classify(50, 10)).toBe("invest");
  expect(classify(50, 50)).toBe("selectivity");
  expect(classify(90, 10)).toBe("selectivity");
  expect(classify(90, 50)).toBe("harvest");
  expect(classify(100, 100)).toBe("harvest");
});

test("revenueShares splits revenue by bucket", () => {
  expect(revenueShares(full.bubbles)).toEqual({ total: 9500, invest: 54, selectivity: 27, harvest: 19 });
});

test("revenueShares of nothing is all zero", () => {
  expect(revenueShares([])).toEqual({ total: 0, invest: 0, selectivity: 0, harvest: 0 });
});

test("plot positions flip both axes so up and right are better", () => {
  expect(toPlot({ x: 15, y: 20 })).toEqual({ x: 85, y: 80 });
  expect(fromPlot({ x: 85, y: 80 })).toEqual({ x: 15, y: 20 });
});

test("formatRevenue shows thousands as $K and millions as $M", () => {
  expect(formatRevenue(900)).toBe("$900K");
  expect(formatRevenue(4200)).toBe("$4.2M");
});
