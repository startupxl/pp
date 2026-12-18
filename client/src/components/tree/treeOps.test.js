import { test, expect } from "vitest";
import { addBranch } from "./treeOps";

const root = { id: "root", text: "Why are sign-ups down?", parentId: null, x: 40, y: 260 };
const price = { id: "p", text: "Price", parentId: "root", x: 300, y: 100 };

test("adds under the named parent", () => {
  const out = addBranch([root, price], { text: "Too high", parentText: " price " }, "x");
  expect(out).toHaveLength(3);
  expect(out[2]).toEqual({ id: "x", text: "Too high", parentId: "p", x: 560, y: 100 });
});

test("falls back to the root", () => {
  const out = addBranch([root, price], { text: "Season", parentText: "Nope" }, "y");
  expect(out[2]).toMatchObject({ id: "y", parentId: "root", x: 300, y: 260 + 110 });
});

test("blank text gives null", () => {
  expect(addBranch([root], { text: "   " }, "z")).toBeNull();
  expect(addBranch([], { text: "A" }, "z")).toBeNull();
});
