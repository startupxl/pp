import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { frameworks } from "../../../server/seed.js";
import { GOALS, FRAMEWORK_META, GLYPH_KINDS, metaFor, whenToUse } from "./frameworkMeta.js";
import { GOOD_LOOKS_LIKE } from "./goodLooksLike.js";
import { FRAMEWORK_GUIDES } from "../frameworkGuides.js";
import { TOOL_ROUTES } from "../startTool.js";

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

const STRATEGY = "swot first_principles porter_five_forces systems_thinking hypothesis ge_mckinsey three_horizons porter strategic_cascade core_competency vrio unit_economics competitive_benchmarking market_sizing decision_sir initiative_workshop gtm_strategy risk_assessment stakeholder_mapping balanced_scorecard mckinsey_7s pricing_packaging innovation_sandbox lean_canvas burn_rate".split(" ");

test("every Strategy framework has 3–5 'what good looks like' points", () => {
  for (const t of STRATEGY) {
    const points = GOOD_LOOKS_LIKE[t];
    expect(Array.isArray(points), t).toBe(true);
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

const LEADERSHIP = "eisenhower_matrix okr product_roadmap project_charter raci retrospective sprint_planning critical_path project_workspace capacity_planning skill_matrix three_sixty_feedback performance_review".split(" ");

test("every Leadership framework has 3–5 'what good looks like' points", () => {
  for (const t of LEADERSHIP) {
    const points = GOOD_LOOKS_LIKE[t];
    expect(Array.isArray(points), t).toBe(true);
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

const WAVE3 = "hero_journey cynefin_framework five_whys star_framework pyramid mece scqa logic_tree communication_audit prep_framework bluf_workshop tell_show_tell".split(" ");

test("every Wave 3 framework has 3–5 'what good looks like' points", () => {
  for (const t of WAVE3) {
    const points = GOOD_LOOKS_LIKE[t];
    expect(Array.isArray(points), t).toBe(true);
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

const WAVE4 = "cash_flow_projection pl_forecasting equity_management investor_relations empathy_map jtbd_workshop customer_journey user_persona customer_health_scorecard team_capacity_heatmap compliance_hub onboarding_roadmap hiring_scorecard recruitment_funnel".split(" ");

test("every Wave 4 framework has 3–5 'what good looks like' points", () => {
  for (const t of WAVE4) {
    const points = GOOD_LOOKS_LIKE[t];
    expect(Array.isArray(points), t).toBe(true);
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

const WAVE5 = "ice_scoring moscow_prioritization sales_pipeline lead_management content_calendar social_media_strategy product_analytics".split(" ");

test("every Wave 5 framework has 3–5 'what good looks like' points", () => {
  for (const t of WAVE5) {
    const points = GOOD_LOOKS_LIKE[t];
    expect(Array.isArray(points), t).toBe(true);
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

const WAVE6 = "offer_fit market_gap".split(" ");

test("every Wave 6 framework is in the catalogue with a route, a guide and 3–5 'what good looks like' points", () => {
  for (const t of WAVE6) {
    expect(frameworks.filter((f) => f.tool === t), t).toHaveLength(1);
    expect(TOOL_ROUTES[t], t).toBeTruthy();
    expect(FRAMEWORK_GUIDES[t], t).toMatchObject({ name: expect.any(String), whatItIs: expect.any(String), whenToUse: expect.any(String), howTo: expect.any(String) });
    const points = GOOD_LOOKS_LIKE[t] || [];
    expect(points.length, t).toBeGreaterThanOrEqual(3);
    expect(points.length, t).toBeLessThanOrEqual(5);
    for (const p of points) expect(p.length, `${t}: ${p}`).toBeLessThan(140);
  }
});

test("framework ids are unique", () => {
  expect(new Set(frameworks.map((f) => f.id)).size).toBe(frameworks.length);
});

test("the billing page states the real number of frameworks", () => {
  expect(readFileSync("src/pages/Billing.jsx", "utf8")).toContain(`all ${frameworks.length} frameworks`);
});
