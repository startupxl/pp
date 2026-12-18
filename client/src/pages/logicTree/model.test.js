import { test, expect } from "vitest";
import { computeIntegrity, integrityLevel, toMermaid } from "./model";

const n = (id, text, parentId = "root") => ({ id, text, parentId });
const root = { id: "root", text: "Q", parentId: null };

test("two siblings with the same text are a duplicate and need review", () => {
  const i = computeIntegrity([root, n("a", "Pricing"), n("b", "pricing")]);
  expect(i.fallacyCount).toBe(1);
  expect(integrityLevel(i)).toBe("Needs Review");
});

test("coverage counts New node leaves as unfilled", () => {
  const i = computeIntegrity([root, n("a", "Real branch"), n("b", "New node")]);
  expect(i.pathCoverage).toBe(50);
});

test("a node with no text doesn't crash", () => {
  expect(() => computeIntegrity([root, { id: "a", parentId: "root" }])).not.toThrow();
});

test("mermaid output", () => {
  expect(toMermaid([{ id: "root", text: "Q", parentId: null }, { id: "c1", text: "A", parentId: "root" }])).toBe('graph TD\n  nroot["Q"]\n  nc1["A"]\n  nroot --> nc1');
});
