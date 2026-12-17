import { test, expect } from "vitest";
import { tierFor, analyze } from "./model";
import { full } from "../../fixtures/core_competency";

test("tierFor: 3 of 3 is core, 2 is strong, fewer is developing", () => {
  expect(tierFor({ valuable: true, unique: true, extendable: true }).label).toBe("Core competency");
  expect(tierFor({ valuable: true, unique: true }).label).toBe("Strong asset");
  expect(tierFor({ valuable: true }).label).toBe("Developing");
  expect(tierFor({}).label).toBe("Developing");
});

test("analyze names the core competencies and counts the developing ones", () => {
  const a = analyze(full.competencies);
  expect(a.core.map((c) => c.name)).toEqual(["Payroll compliance engine for 40 countries"]);
  expect(a).toMatchObject({ corePct: 33, developing: 1 });
});

test("analyze handles an empty list", () => {
  expect(analyze([])).toMatchObject({ core: [], corePct: 0, developing: 0 });
});
