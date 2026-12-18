import { test, expect } from "vitest";
import { runAudit, auditDetails, toOutline } from "./model";

const n = (id, text, parentId = "root") => ({ id, text, parentId });
const root = { id: "root", text: "Q", parentId: null };

test("siblings that say the same thing overlap, whatever the case", () => {
  const nodes = [root, n("a", "Price"), n("b", "price ")];
  expect(runAudit(nodes).overlaps).toBe(true);
  expect(auditDetails(nodes).overlaps).toEqual([{ parentId: "root", empty: false }]);
});

test("a parent with one child is a gap", () => {
  const nodes = [root, n("a", "A"), n("b", "B"), n("a1", "A1", "a")];
  expect(runAudit(nodes).gaps).toBe(true);
  expect(auditDetails(nodes).gaps).toEqual(["a"]);
});

test("empty siblings count as an overlap, marked empty", () => {
  const nodes = [root, n("a", ""), n("b", "")];
  expect(runAudit(nodes).overlaps).toBe(true);
  expect(auditDetails(nodes).overlaps).toEqual([{ parentId: "root", empty: true }]);
});

test("outline indents children", () => {
  expect(toOutline([{ id: "root", text: "Root", parentId: null }, n("a", "A"), n("a1", "A1", "a")])).toBe("- Root\n  - A\n    - A1\n");
});
