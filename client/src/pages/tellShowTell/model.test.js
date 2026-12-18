import { test, expect } from "vitest";
import { analyzeTST, withDefaults } from "./model";
import { full } from "../../fixtures/tell_show_tell";

test("the full talk is ready to deliver at 97", () => {
  const a = analyzeTST(withDefaults(full));
  expect(a.readiness).toBe(97);
  expect(a.phase).toBe("Ready to deliver");
  expect(a.missing).toEqual([]);
});

test("an empty talk is 0 with six things missing", () => {
  const a = analyzeTST(withDefaults({}));
  expect(a.readiness).toBe(0);
  expect(a.missing).toHaveLength(6);
});

test("keeps a single stored agenda point and adds one blank", () => {
  expect(withDefaults({ agendaPoints: ["Pricing"] }).agendaPoints).toEqual(["Pricing", ""]);
});

test("keeps stored takeaways and pads to three", () => {
  expect(withDefaults({ takeaways: ["A"] }).takeaways).toEqual(["A", "", ""]);
});

test("missing strings and odd values don't throw", () => {
  expect(() => analyzeTST(withDefaults({ hook: null, agendaPoints: "x", takeaways: [null, 3] }))).not.toThrow();
});
