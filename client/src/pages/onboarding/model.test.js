import { test, expect } from "vitest";
import { analyzeOnboarding, defaultData } from "./model";

test("the defaults: 43% done, now in week 1", () => {
  const a = analyzeOnboarding(defaultData());
  expect(a.overallProgress).toBe(43);
  expect(a.currentPhase.label).toBe("Week 1: Settling In");
  expect(a.doneCount).toBe(3);
  expect(a.taskCount).toBe(7);
});

test("a phase without tasks doesn't throw", () => {
  const a = analyzeOnboarding({ phases: [{ label: "Later" }, { label: "Now", tasks: [{ done: true }] }] });
  expect(a.phaseProgress.map((p) => p.total)).toEqual([0, 1]);
  expect(a.overallProgress).toBe(100);
});

test("with no phases there's no current phase", () => {
  expect(analyzeOnboarding({ phases: [] }).currentPhase).toBeUndefined();
});
