import { test, expect } from "vitest";
import { computeAudit, computeReadiness, withDefaults } from "./model";

const arg = (text, evidence = []) => ({ id: "x", label: "L", text, evidence });

test("readiness: answer only, texts without evidence, all evidence", () => {
  expect(computeReadiness(withDefaults({ answer: "Do it" }))).toBe(25);
  expect(computeReadiness({ answer: "Do it", arguments: [arg("a"), arg("b"), arg("c")] })).toBe(63);
  const ev = [{ id: "e", text: "x" }];
  expect(computeReadiness({ answer: "Do it", arguments: [arg("a", ev), arg("b", ev), arg("c", ev)] })).toBe(100);
});

test("an argument without an evidence array doesn't throw", () => {
  const d = { answer: "A", arguments: [{ id: "a", label: "L", text: "t" }] };
  expect(() => computeReadiness(d)).not.toThrow();
  expect(computeAudit(d).hierarchicalGrouping).toBe(false);
});

test("audit: duplicates, gaps and evidence", () => {
  const a = computeAudit({ arguments: [arg("Same"), arg("same "), arg("")] });
  expect(a.mutuallyExclusive).toBe(false);
  expect(a.collectivelyExhaustive).toBe(false);
  expect(a.gapCount).toBe(1);
});

test("defaults: three arguments only when missing", () => {
  expect(withDefaults({}).arguments).toHaveLength(3);
  expect(withDefaults({ arguments: [] }).arguments).toEqual([]);
});

test("a blank evidence line isn't evidence", () => {
  const data = { answer: "", arguments: [arg("A", [{ id: "e", text: "   " }])] };
  expect(computeAudit(data).hierarchicalGrouping).toBe(false);
  expect(computeReadiness(data)).toBe(computeReadiness({ answer: "", arguments: [arg("A")] }));
});
