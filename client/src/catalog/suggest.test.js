import { test, expect } from "vitest";
import { frameworks } from "../../../server/seed.js";
import { suggestFrameworks } from "./suggest.js";

const tools = (text) => suggestFrameworks(text, frameworks).map((f) => f.tool);

test("a drop in sign-ups points at root-cause frameworks first", () => {
  expect(["issue_tree", "five_whys"]).toContain(tools("our sign-ups dropped")[0]);
});

test("a question about cash lasting points at Burn Rate first", () => {
  expect(tools("how long will our cash last")[0]).toBe("burn_rate");
});

test("raising prices includes Pricing & Packaging", () => {
  expect(tools("decide whether to raise prices")).toContain("pricing_packaging");
});

test("at most three, never the same tool twice", () => {
  const out = tools("set goals and okr objectives for the team this quarter");
  expect(out.length).toBeLessThanOrEqual(3);
  expect(new Set(out).size).toBe(out.length);
});

test("empty or stop-word-only text suggests nothing", () => {
  expect(tools("")).toEqual([]);
  expect(tools("   the and our  ")).toEqual([]);
});

test("fewer than three keyword matches are topped up from the best match's goal", async () => {
  const { FRAMEWORK_META } = await import("./frameworkMeta.js");
  const out = suggestFrameworks("how long will our cash last", frameworks);
  expect(out).toHaveLength(3);
  expect(out[0].tool).toBe("burn_rate");
  expect(out.every((f) => FRAMEWORK_META[f.tool].goal === "money")).toBe(true);
});
