import { test, expect } from "vitest";
import { analyzeIce, defaultData } from "./model";

test("the defaults rank by impact × confidence × ease", () => {
  const a = analyzeIce(defaultData());
  expect(a.sorted.map((i) => i.name)).toEqual(["New Landing Page Hero", "Refactor API Infrastructure", "LinkedIn Content Automation", "Enterprise Security Audit"]);
  expect(a.sorted.map((i) => i.score)).toEqual([504, 360, 324, 200]);
  expect(a.avgScore).toBe(347);
  expect(a.maxScore).toBe(504);
});

test("a blank score counts as 0, not NaN", () => {
  const a = analyzeIce({ initiatives: [{ name: "A", impact: "", confidence: 5, ease: 5 }] });
  expect(a.scored[0].score).toBe(0);
  expect(a.avgScore).toBe(0);
});

test("no initiatives gives an average of 0 and a bar maximum of 1", () => {
  for (const initiatives of [[], undefined, null]) {
    const a = analyzeIce({ initiatives });
    expect(a.sorted).toEqual([]);
    expect(a.avgScore).toBe(0);
    expect(a.maxScore).toBe(1);
  }
});
