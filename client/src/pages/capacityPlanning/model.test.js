import { test, expect } from "vitest";
import { analyzeCapacity, projectPct, tierFor } from "./model";

test("tier thresholds", () => {
  expect(tierFor(110).label).toBe("Critical");
  expect(tierFor(100).label).toBe("High");
  expect(tierFor(70).label).toBe("Optimal");
  expect(tierFor(69).label).toBe("Available");
});

test("suggests moving hours from the busiest to the freest person", () => {
  const a = analyzeCapacity([
    { name: "Ana", capacityHours: 40, allocatedHours: 50 },
    { name: "Ben", capacityHours: 40, allocatedHours: 20 },
  ]);
  expect(a.avgUtilization).toBe(88);
  expect(a.insight).toBe("Reassign ~10h from Ana (125%) to Ben (50%) to balance load.");
});

test("zero capacity or zero project hours give 0, not NaN", () => {
  expect(analyzeCapacity([{ name: "X", capacityHours: 0, allocatedHours: 10 }]).withPct[0].pct).toBe(0);
  expect(projectPct({ totalHours: 0, allocatedHours: 5 })).toBe(0);
});

test("a member with no allocated hours shows 0%, not NaN", () => {
  expect(analyzeCapacity([{ name: "X", capacityHours: 40 }]).withPct[0].pct).toBe(0);
});
