import { test, expect } from "vitest";
import { analyzePersona, missingParts } from "./model";

const filled = {
  name: "Maya", role: "Ops lead", keyConcern: "Too many tools", quote: "I live in spreadsheets",
  motivations: [{}, {}], dayInLife: [{}, {}, {}], painPoints: ["a", "b"],
};

test("four fields, 2 motivations, 3 day entries and 2 pains score 83", () => {
  expect(analyzePersona(filled).completeness).toBe(83);
});

test("a budget pain gets the value angle, and a non-string pain doesn't throw", () => {
  const a = analyzePersona({ painPoints: ["Our budget is tight", 42, null] });
  expect(a.strategies[0].angle).toBe("Show a clear, fast return on what they spend.");
  expect(a.strategies[1].angle).toBe("Remove this friction directly in the core workflow.");
  expect(a.strategies).toHaveLength(3);
});

test("the trust angle reads without a dash", () => {
  expect(analyzePersona({ painPoints: ["Worried about risk"] }).strategies[0].angle).toBe("De-risk with proof: case studies, guarantees or a low-commitment trial.");
});

test("missing parts lists what's still blank", () => {
  expect(missingParts({})).toEqual(["name", "role", "key concern", "quote", "motivations", "a day in the life", "pain points"]);
  expect(missingParts(filled)).toEqual([]);
});

test("non-string fields don't throw", () => {
  expect(analyzePersona({ name: 5, role: null }).completeness).toBe(10);
});
