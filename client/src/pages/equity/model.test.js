import { test, expect } from "vitest";
import { analyzeEquity, defaultData } from "./model";

test("the default cap table: founders ~52%, investors ~34%, pool ~14%", () => {
  const a = analyzeEquity(defaultData());
  expect(a.totalShares).toBe(17200000);
  expect(a.founderPct).toBeCloseTo(52.33, 2);
  expect(a.investorPct).toBeCloseTo(33.72, 2);
  expect(a.esopPct).toBeCloseTo(13.95, 2);
});

test("a 2,000,000-share round", () => {
  const a = analyzeEquity({ ...defaultData(), newRoundShares: 2000000 });
  expect(a.newHolderPostOwnership).toBeCloseTo(10.42, 2);
  expect(a.postRound[0].postOwnership).toBeCloseTo(23.44, 2);
  expect(a.avgDilution).toBeCloseTo(-2.604, 3);
});

test("a holder with no name or type and text shares doesn't throw and counts 0", () => {
  const a = analyzeEquity({ shareholders: [{ shares: "4,500,000" }, { name: "Jo (Founder)", type: "Common", shares: 100 }], esopPoolShares: "" });
  expect(a.totalShares).toBe(100);
  expect(a.founderPct).toBe(100);
});

test("a missing shareholder list doesn't throw", () => {
  expect(analyzeEquity({ shareholders: null }).totalShares).toBe(0);
});
