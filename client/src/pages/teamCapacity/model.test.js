import { test, expect } from "vitest";
import { analyzeCapacity, defaultData, cellTier } from "./model";

test("the defaults: 110% / 127% / 92%, overall 109, Engineering most stretched", () => {
  const a = analyzeCapacity(defaultData());
  expect(a.withAvg.map((d) => d.utilization.toFixed(2))).toEqual(["109.78", "126.67", "92.00"]);
  expect(a.globalUtilization).toBe(109);
  expect(a.overloaded[0].name).toBe("Engineering");
});

test("a team with no hours and no capacity doesn't throw", () => {
  const a = analyzeCapacity({ departments: [{ name: "Ops", capacityHours: 0 }] });
  expect(a.withAvg[0].utilization).toBe(0);
  expect(a.globalUtilization).toBe(0);
});

test("cell tiers: 120%+ over, 100%+ full", () => {
  expect([cellTier(54, 45), cellTier(45, 45), cellTier(44, 45), cellTier(10, 0)]).toEqual(["Over", "Full", "", ""]);
});

test("odd hours count as 0", () => {
  expect(analyzeCapacity({ departments: [{ capacityHours: 10, hours: ["", 10] }] }).withAvg[0].utilization).toBe(50);
});
