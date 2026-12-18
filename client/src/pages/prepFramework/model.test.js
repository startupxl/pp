import { test, expect } from "vitest";
import { analyzePrep, shortVersion } from "./model";

test("credibility counts completeness and numbers in reason and example", () => {
  const a = analyzePrep({ point: "Ship it.", reason: "3 clinics asked", example: "churn fell 40%", reinforcePoint: "Ship it now." });
  expect(a.credibility).toBe(80);
  expect(a.digitCount).toBe(2);
});

test("an empty message has no content", () => {
  expect(analyzePrep({}).hasContent).toBe(false);
});

test("the short version joins the four parts", () => {
  expect(shortVersion({ point: "A.", reason: "B.", example: "", reinforcePoint: "D." })).toBe("A. B. D.");
});
