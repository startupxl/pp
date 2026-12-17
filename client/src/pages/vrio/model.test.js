import { test, expect } from "vitest";
import { verdictFor, summarize } from "./model";
import { full } from "../../fixtures/vrio";

test("verdictFor follows the VRIO chain", () => {
  expect(verdictFor({}).label).toBe("Competitive disadvantage");
  expect(verdictFor({ valuable: true }).label).toBe("Competitive parity");
  expect(verdictFor({ valuable: true, rare: true }).label).toBe("Temporary advantage");
  expect(verdictFor({ valuable: true, rare: true, inimitable: true }).label).toBe("Unused potential");
  expect(verdictFor({ valuable: true, rare: true, inimitable: true, organized: true }).label).toBe("Sustained advantage");
});

test("summarize counts each verdict and keeps the page's picks", () => {
  const s = summarize(full.resources);
  expect(s).toMatchObject({ total: 4, sustained: 1, unused: 1, temporary: 1, parityOrWorse: 1, healthScore: 75 });
  expect(s.protectionPick.name).toMatch(/Direct trade/);
  expect(s.gapPick.name).toMatch(/Roasting profiles/);
  expect(s.recommendationPick.name).toMatch(/Cafe/);
});

test("summarize handles an empty list", () => {
  expect(summarize([])).toMatchObject({ total: 0, sustained: 0, healthScore: 0 });
});
