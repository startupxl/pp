import { test, expect } from "vitest";
import { analyzeEmpathy } from "./model";

const one = { says: ["a"], thinks: ["b"], does: ["c"], feels: ["d"], pains: ["p"], gains: ["g"] };

test("one note in each quadrant plus a pain and a gain scores 88", () => {
  expect(analyzeEmpathy(one).empathyScore).toBe(88);
});

test("more pains than gains says to remove the biggest frustration", () => {
  expect(analyzeEmpathy({ ...one, pains: ["x", "y", "z"], gains: ["g"] }).insight).toBe(
    "More pains than gains (3 vs 1). Remove the biggest frustration before pitching anything new."
  );
});

test("balanced and gain-led notes read in plain words", () => {
  expect(analyzeEmpathy(one).insight).toBe("Pains and gains are balanced (1 each). Frame it as: remove one, unlock the other.");
  expect(analyzeEmpathy({ ...one, gains: ["a", "b"] }).insight).toMatch(/^More gains than pains \(2 vs 1\)\./);
});

test("an area that isn't a list doesn't throw", () => {
  expect(analyzeEmpathy({ says: "x" }).empathyScore).toBe(0);
});
