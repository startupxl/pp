import { test, expect } from "vitest";
import { analyzePipeline, defaultData } from "./model";

test("the defaults give the forecast, open pipeline and closed totals", () => {
  const a = analyzePipeline(defaultData());
  expect(a.weightedForecast).toBeCloseTo(423900, 5);
  expect(a.totalPipeline).toBe(454500);
  expect(a.closedWon).toBe(85000);
  expect(a.byStage.map((s) => s.deals.length)).toEqual([1, 1, 1, 1, 1]);
});

test("a value that isn't a number counts as 0 and a missing chance as 0%", () => {
  const a = analyzePipeline({ deals: [{ stage: "discovery", value: "25k", winProb: 50 }, { stage: "proposal", value: "1000" }] });
  expect(a.weightedForecast).toBe(0);
  expect(a.totalPipeline).toBe(1000);
});

test("a deal in an unknown stage is kept in other and counts as open", () => {
  const a = analyzePipeline({ deals: [{ stage: "closed", value: 10, winProb: 100 }, { stage: "won", value: 500, winProb: 50 }] });
  expect(a.other.map((d) => d.index)).toEqual([1]);
  expect(a.totalPipeline).toBe(500);
  expect(a.weightedForecast).toBe(260);
});

test("missing deals don't throw", () => {
  expect(analyzePipeline({}).weightedForecast).toBe(0);
  expect(analyzePipeline({ deals: null }).other).toEqual([]);
});
