import { test, expect } from "vitest";
import { num, numOrNull, clamp } from "./num";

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

test("clamp rounds and keeps a value in range", () => {
  expect(clamp(15, 1, 10)).toBe(10);
  expect(clamp("", 1, 10)).toBe(1);
  expect(clamp("7", 1, 10)).toBe(7);
  expect(clamp(6.6, 1, 10)).toBe(7);
});
