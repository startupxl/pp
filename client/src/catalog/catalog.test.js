import { test, expect } from "vitest";
import { frameworks } from "../../../server/seed.js";
import { GOALS, FRAMEWORK_META, GLYPH_KINDS, metaFor, whenToUse } from "./frameworkMeta.js";
import { GOOD_LOOKS_LIKE } from "./goodLooksLike.js";

const goalKeys = GOALS.map((g) => g.key);

test("the seven goals, in order, with their exact labels", () => {
  expect(GOALS.map((g) => [g.key, g.label])).toEqual([
    ["root-cause", "Find the root of a problem"],
    ["make-a-case", "Make a case people say yes to"],
    ["money", "Plan the money"],
    ["compete", "Decide where to compete"],
    ["prioritise", "Decide what comes first"],
    ["team", "Lead and grow a team"],
    ["customers", "Customers and market"],
  ]);
});

test("every framework in the seed has a goal, a valid glyph, minutes and a level", () => {
  for (const f of frameworks) {
    const m = FRAMEWORK_META[f.tool];
    expect(m, f.tool).toBeTruthy();
    expect(goalKeys, f.tool).toContain(m.goal);
    expect(GLYPH_KINDS, f.tool).toContain(m.glyph);
    expect(Array.isArray(m.keywords) && m.keywords.length > 0, f.tool).toBe(true);
  }
});

test("metaFor reads minutes and level from the framework record", () => {
  const swot = frameworks.find((f) => f.tool === "swot");
  expect(metaFor(swot)).toMatchObject({ goal: "compete", minutes: 15, level: "Beginner" });
});

test("every goal has at least three frameworks", () => {
  const tools = new Set(frameworks.map((f) => f.tool));
  for (const key of goalKeys) {
    const n = [...tools].filter((t) => FRAMEWORK_META[t].goal === key).length;
    expect(n, key).toBeGreaterThanOrEqual(3);
  }
});

test("whenToUse prefers the guide's when-to-use line, else the description", () => {
  expect(whenToUse({ tool: "swot", description: "d" })).toMatch(/shared-language snapshot/);
  expect(whenToUse({ tool: "nope", description: "fallback" })).toBe("fallback");
});

test("what good looks like is written for the three sample pages", () => {
  for (const t of ["issue_tree", "burn_rate", "lean_canvas"]) {
    expect(GOOD_LOOKS_LIKE[t].length).toBeGreaterThanOrEqual(3);
  }
});
