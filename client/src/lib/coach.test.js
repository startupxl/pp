import { test, expect } from "vitest";
import { coachNumber, coachText } from "./coach";
import { isDate } from "./date";
import { leader } from "./leader";

test("coachNumber: a missing number takes the fallback, an unreadable one is null", () => {
  expect([coachNumber(undefined, 5), coachNumber(null, 5), coachNumber("", 5)]).toEqual([5, 5, 5]);
  expect([coachNumber("12", 0), coachNumber(0, 5)]).toEqual([12, 0]);
  expect([coachNumber("$25,000", 0), coachNumber("high", 5), coachNumber("8/10", 5), coachNumber({}, 5), coachNumber([7], 5)]).toEqual([null, null, null, null, null]);
});

test("coachText: only text and numbers, trimmed", () => {
  expect([coachText(" Pilot "), coachText(360), coachText({ a: 1 }), coachText(null)]).toEqual(["Pilot", "360", "", ""]);
});

test("isDate: real days only", () => {
  expect([isDate("2026-01-30"), isDate("2028-02-29")]).toEqual([true, true]);
  expect([isDate("2026-02-31"), isDate("2026-13-45"), isDate("mid January"), isDate(""), isDate(undefined)]).toEqual([false, false, false, false, false]);
});

test("leader: the outright most common value, ignoring blanks", () => {
  expect(leader(["a", "b", "a"])).toBe("a");
  expect(leader(["a", "b"])).toBeNull();
  expect(leader(["a"])).toBeNull();
  expect(leader([undefined, "", "", "a", "a"])).toBe("a");
});
