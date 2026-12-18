import { test, expect } from "vitest";
import { analyzeFiveWhys, deepestAnswer, withDefaults } from "./model";

const whys = (texts) => texts.map((text, i) => ({ id: `w${i + 1}`, text }));

test("depth counts answered whys; a root cause completes it", () => {
  const d = { problem: "P", whys: whys(["a", "b", "c", "", ""]), rootCause: "" };
  expect(analyzeFiveWhys(d)).toEqual({ depth: 3, complete: false });
  expect(analyzeFiveWhys({ ...d, rootCause: "Fix it" }).complete).toBe(true);
  expect(analyzeFiveWhys({ whys: [{ id: "x" }] }).depth).toBe(0);
});

test("the deepest answer is the last filled why", () => {
  expect(deepestAnswer({ whys: whys(["a", "", "c", ""]) })).toBe("c");
  expect(deepestAnswer({ whys: [] })).toBe("");
});

test("defaults: the sample only for a brand-new document, otherwise pad to five", () => {
  expect(withDefaults({}).problem).toMatch(/Onboarding/);
  const padded = withDefaults({ problem: "Late orders", whys: whys(["a"]) });
  expect(padded.problem).toBe("Late orders");
  expect(padded.whys).toHaveLength(5);
  expect(padded.whys[0]).toEqual({ id: "w1", text: "a" });
});
