import { test, expect } from "vitest";
import { analyzeKeyResults, statusFor } from "./model";

test("status thresholds at 70 and 40", () => {
  expect(statusFor(70).label).toBe("On track");
  expect(statusFor(69).label).toBe("At risk");
  expect(statusFor(40).label).toBe("At risk");
  expect(statusFor(39).label).toBe("Off track");
});

test("average progress and the weakest key result by progress times confidence", () => {
  const a = analyzeKeyResults([
    { title: "Signups", progress: 80, confidence: 0.9 },
    { title: "Churn", progress: 30, confidence: 0.4 },
  ]);
  expect(a.avgProgress).toBe(55);
  expect(a.weakest.title).toBe("Churn");
  expect(a.insight).toMatch(/"Churn" is trailing at 30% with confidence 40%/);
});

test("no key results: no average and a prompt", () => {
  expect(analyzeKeyResults(undefined)).toMatchObject({ avgProgress: 0 });
});
