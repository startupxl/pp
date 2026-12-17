import { test, expect } from "vitest";
import { analyzeSir, normalizeSir } from "./model";
import { full } from "../../fixtures/decision_sir";

test("keeps the page's confidence, ROI and risk read", () => {
  const a = analyzeSir(full);
  expect(a.confidence).toBe(94); // 55 + 14 (two points) + 15 + 10
  expect(a.roi).toBe(400); // (12000×8 + 8000×12) / (8000×6)
  expect(a.riskFactor).toBe("Elevated");
  expect(a.monthsToValue).toBe(4);
  expect(a.summary).toMatch(/^The data suggests high churn risk alongside an estimated \$12,000\/hr exposure and \$8,000\/mo/);
});

test("an empty or old document gets the page's fill-ins and no crash", () => {
  expect(normalizeSir({ situationPoints: [], steps: null }).situationPoints).toEqual(["", "", ""]);
  const a = analyzeSir({ situationPoints: [null], steps: [{}] });
  expect(a.roi).toBe(0);
});
