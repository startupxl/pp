import { test, expect } from "vitest";
import { analyzeGtm } from "./model";
import { full } from "../../fixtures/gtm_strategy";

test("conversion per stage, biggest drop and overall", () => {
  const a = analyzeGtm(full);
  expect(a.withConversion.map((s) => s.conversion)).toEqual([null, 25, 18, 50, 25]);
  expect(a.bottleneck.id).toBe("sql");
  expect(a.bottleneck.from.label).toBe("MQLs");
  expect(a.overallConversion).toBeCloseTo(0.5625);
  expect(a).toMatchObject({ checklistDone: 1, checklistTotal: 3 });
});

test("zero counts give no conversion and no bottleneck", () => {
  const a = analyzeGtm({ funnelStages: [{ id: "a", label: "A", count: 0 }, { id: "b", label: "B", count: 0 }] });
  expect(a.withConversion[1].conversion).toBe(null);
  expect(a.bottleneck).toBe(null);
  expect(a.overallConversion).toBe(0);
});
