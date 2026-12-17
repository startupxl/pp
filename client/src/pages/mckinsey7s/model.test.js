import { test, expect } from "vitest";
import { analyze7s, elementsFor } from "./model";
import { full } from "../../fixtures/mckinsey_7s";

test("counts assessed elements and keeps the page's tiers", () => {
  const a = analyze7s(full);
  expect(a).toMatchObject({ complete: 5, harmony: 71, hardComplete: 3, softComplete: 2, tier: "Emerging alignment" });
  expect(a.gaps).toEqual(["Shared values", "Staff"]);
});

test("old documents missing elements still list all seven", () => {
  const list = elementsFor({ elements: [{ key: "staff", assessment: "x", complete: true }] });
  expect(list.map((e) => e.key)).toEqual(["strategy", "structure", "systems", "shared_values", "style", "staff", "skills"]);
  expect(list[5]).toMatchObject({ assessment: "x", complete: true, index: 0 });
  expect(list[0].index).toBe(-1);
});
