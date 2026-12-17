import { test, expect } from "vitest";
import { analyzeEisenhower, quadrantFor } from "./model";

test("quadrantFor gives all four boxes", () => {
  expect(quadrantFor(true, true)).toBe("do");
  expect(quadrantFor(false, true)).toBe("schedule");
  expect(quadrantFor(true, false)).toBe("delegate");
  expect(quadrantFor(false, false)).toBe("delete");
});

test("overloaded when there's more to do now than to plan, with at least three", () => {
  const t = (urgent, important) => ({ text: "x", urgent, important });
  expect(analyzeEisenhower({ tasks: [t(1, 1), t(1, 1), t(1, 1), t(0, 1), t(0, 1)] }).overloaded).toBe(true);
  expect(analyzeEisenhower({ tasks: [t(1, 1), t(1, 1), t(1, 1), t(0, 1), t(0, 1), t(0, 1)] }).overloaded).toBe(false);
});
