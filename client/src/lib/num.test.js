import { test, expect } from "vitest";
import { num, numOrNull } from "./num";

test("num keeps finite numbers and turns everything else into 0", () => {
  expect(num(12)).toBe(12);
  expect(num("70")).toBe(70);
  for (const v of ["", null, undefined, "abc", "4,500,000", NaN, Infinity]) expect(num(v)).toBe(0);
});

test("numOrNull says 'not set' for blanks and non-numbers", () => {
  expect(numOrNull("70")).toBe(70);
  expect(numOrNull(0)).toBe(0);
  for (const v of ["", null, undefined, "abc", Infinity]) expect(numOrNull(v)).toBeNull();
});
