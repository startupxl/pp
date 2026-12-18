import { test, expect } from "vitest";
import { analyzeRoadmap, moveMilestone } from "./model";

const q = (id, progresses) => ({ id, label: id.toUpperCase(), milestones: progresses.map((p) => ({ title: `m${p}`, progress: p })) });

test("average progress and the weakest quarter", () => {
  const a = analyzeRoadmap([q("q1", [80, 60]), q("q2", [20]), q("q3", []), q("q4", [])]);
  expect(a.avgProgress).toBe(53);
  expect(a.weakest).toMatchObject({ id: "q2", avg: 20, count: 1 });
  expect(a.insight).toMatch(/^Q2 is trailing at 20%/);
});

test("moving a milestone keeps every field and appends it, even without ids", () => {
  const quarters = [{ label: "A", milestones: [{ title: "x", category: "Feature", description: "d", progress: 40 }, { title: "y" }] }, { label: "B", milestones: [{ title: "z" }] }];
  const next = moveMilestone(quarters, 0, 0, 1);
  expect(next[0].milestones).toEqual([{ title: "y" }]);
  expect(next[1].milestones).toEqual([{ title: "z" }, { title: "x", category: "Feature", description: "d", progress: 40 }]);
  expect(moveMilestone(quarters, 0, 0, -1)).toBe(quarters);
});
