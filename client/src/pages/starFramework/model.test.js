import { test, expect } from "vitest";
import { analyzeStar, storyText } from "./model";

test("scores a short complete story", () => {
  const a = analyzeStar({ situation: "a", task: "b", action: "I led the migration", result: "Cut costs 40%" });
  expect(a.impactScore).toBe(67);
  expect(a.grade).toBe("B");
  expect(a.quantified).toHaveLength(1);
  expect(a.verbsUsed).toEqual(["led"]);
});

test("an empty story has no content and scores 0", () => {
  const a = analyzeStar({});
  expect(a.hasContent).toBe(false);
  expect(a.impactScore).toBe(0);
});

test("the story joins the filled parts in order", () => {
  expect(storyText({ situation: "A.", task: "", action: "C.", result: undefined })).toBe("A. C.");
});
