import { test, expect } from "vitest";
import { analyzeFeedback } from "./model";

const comps = [{ name: "Vision", score: 4.2 }, { name: "Coaching", score: 3 }];

test("two or more blind spots lead the summary", () => {
  const a = analyzeFeedback({ competencies: comps, johari: { blind: ["a", "b"] } });
  expect(a.summary).toMatch(/^2 blind spots were flagged/);
  expect(a.avg).toBe(3.6);
});

test("otherwise a weakest score of 3 or less is named", () => {
  expect(analyzeFeedback({ competencies: comps, johari: { blind: ["a"] } }).summary).toMatch(/^"Coaching" is the lowest-rated competency \(3\/5\)/);
});

test("more start than keep items gives the stretch balance line", () => {
  expect(analyzeFeedback({ competencies: comps, startDoing: [{}, {}], keepDoing: [{}] }).balance).toMatch(/stretch/);
});
