import { test, expect } from "vitest";
import { analyzeJourney, actsFor, defaultStages } from "./model";

const nine = defaultStages();

test("counts filled stages and finds the next gap", () => {
  const stages = nine.map((s, i) => ({ ...s, text: i < 3 ? "done" : "" }));
  const a = analyzeJourney({ stages });
  expect(a.pct).toBe(33);
  expect(a.filledCount).toBe(3);
  expect(a.nextGap.label).toBe(nine[3].label);
});

test("a stage without text is empty, not a crash", () => {
  const a = analyzeJourney({ stages: [{ id: "x", label: "X" }, { id: "y", label: "Y", text: "y" }] });
  expect(a.filledCount).toBe(1);
  expect(a.nextGap.label).toBe("X");
});

test("groups stages into acts by position", () => {
  const acts = actsFor(nine.slice(0, 8));
  expect(acts.map((a) => a.stages.length)).toEqual([3, 4, 1]);
  expect(acts[2].stages[0].index).toBe(7);
});
