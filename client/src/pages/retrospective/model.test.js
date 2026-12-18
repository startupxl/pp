import { test, expect } from "vitest";
import { analyzeRetro, vote } from "./model";

test("the most-voted note is picked across all columns", () => {
  const a = analyzeRetro({ start: [{ text: "a", votes: 2 }], stop: [{ text: "b", votes: 5 }], continue: [{ text: "c", votes: 3 }] }, [{ done: true }, { done: false }]);
  expect(a.topVoted).toMatchObject({ text: "b", votes: 5, column: "Stop" });
  expect(a.insight).toBe("1 of 2 actions done.");
});

test("votes never go below zero", () => {
  expect(vote({ text: "a", votes: 0 }, -1).votes).toBe(0);
  expect(vote({ text: "a" }, 1).votes).toBe(1);
});
