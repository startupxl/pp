import { test, expect } from "vitest";
import { analyzeReview } from "./model";

const withRatings = (...r) => ({ competencies: r.map((rating, i) => ({ name: `C${i}`, rating })) });

test("average rating picks the tier", () => {
  expect(analyzeReview(withRatings(5, 4)).tier).toBe("Exceptional"); // 4.5
  expect(analyzeReview(withRatings(4, 4, 4, 3.2)).tier).toBe("Exceeds expectations"); // 3.8
  expect(analyzeReview(withRatings(3, 3)).tier).toBe("Meets expectations");
  expect(analyzeReview(withRatings(3, 2.8)).tier).toBe("Needs improvement"); // 2.9
});

test("the summary includes OKR progress", () => {
  const a = analyzeReview({ ...withRatings(4, 4), okrs: [{ progress: 40 }, { progress: 80 }] });
  expect(a.summary).toContain("OKR progress is tracking at 60%");
  expect(a.summary).not.toContain("—");
});
