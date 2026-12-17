import { test, expect } from "vitest";
import { computeCompletion, sectionDone } from "./model";

test("purpose alone is one sixth", () => {
  expect(computeCompletion({ purpose: "Why" })).toBe(17);
});

test("half-finished milestones and criteria count half", () => {
  expect(
    computeCompletion({
      purpose: "Why",
      objectives: [{}],
      milestones: [{ status: "Completed" }, { status: "Planned" }],
      successCriteria: [{ done: true }, { done: false }],
      risks: [{}],
      requirements: [{}],
    })
  ).toBe(83);
});

test("a section is done when it has content", () => {
  expect(sectionDone({ purpose: "  " }, "purpose")).toBe(false);
  expect(sectionDone({ risks: [{}] }, "risks")).toBe(true);
});
