import { test, expect } from "vitest";
import { expectOriginalFieldsKept, keyPaths } from "./pageKit";

const original = { cash: 10, costs: [{ id: "a", amount: 5 }], meta: { note: "x" } };

test("keyPaths lists every leaf path", () => {
  expect(keyPaths(original).sort()).toEqual(["cash", "costs.0.amount", "costs.0.id", "meta.note"]);
});

test("passes when a field is added", () => {
  expect(() => expectOriginalFieldsKept(original, { ...original, growth: 4 })).not.toThrow();
});

test("fails when a field is removed", () => {
  expect(() => expectOriginalFieldsKept(original, { cash: 10, costs: [{ id: "a", amount: 5 }] })).toThrow(/meta.note/);
});

test("fails when a field changes, unless the test says it was edited", () => {
  const saved = { ...original, cash: 99 };
  expect(() => expectOriginalFieldsKept(original, saved)).toThrow(/cash/);
  expect(() => expectOriginalFieldsKept(original, saved, ["cash"])).not.toThrow();
});
