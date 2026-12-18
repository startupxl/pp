import { test, expect } from "vitest";
import { appendText, has, joinFilled } from "./text";

test("appendText keeps what's there and adds a blank line", () => {
  expect(appendText("I led it.", "Then more.")).toBe("I led it.\n\nThen more.");
  expect(appendText("  ", "First.")).toBe("First.");
  expect(appendText(undefined, "First.")).toBe("First.");
});

test("has and joinFilled ignore blanks and non-strings", () => {
  expect(has(" ")).toBe(false);
  expect(has(0)).toBe(true);
  expect(joinFilled(["A.", "", undefined, "B."])).toBe("A. B.");
  expect(joinFilled(["A", "B"], "\n\n")).toBe("A\n\nB");
});
