import { test, expect } from "vitest";
import { analyzeJourney, defaultStages, withDefaults, frictionLevel } from "./model";

test("the default stages: health 80, most friction at Consideration", () => {
  const a = analyzeJourney({ stages: defaultStages() });
  expect(a.journeyHealth).toBe(80);
  expect(a.riskiestStage.name).toBe("Consideration");
});

test("a stage with no actions and blank friction doesn't throw", () => {
  const a = analyzeJourney({ stages: [{ name: "Trial", friction: "" }, { name: "Buy", friction: 40 }] });
  expect(a.journeyHealth).toBe(80);
  expect(a.riskiestStage.name).toBe("Buy");
});

test("missing or empty stages get the five defaults, in memory", () => {
  expect(withDefaults({}).stages).toHaveLength(5);
  expect(withDefaults({ stages: [] }).stages).toHaveLength(5);
  expect(withDefaults({ stages: [{ name: "Only" }] }).stages).toHaveLength(1);
});

test("friction levels: 60+ high, 35+ medium", () => {
  expect([frictionLevel(60), frictionLevel(35), frictionLevel(34), frictionLevel("")]).toEqual(["High", "Medium", "Low", "Low"]);
});
