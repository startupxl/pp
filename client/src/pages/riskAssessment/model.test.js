import { test, expect } from "vitest";
import { severityFor, analyzeRisk } from "./model";
import { full } from "../../fixtures/risk_assessment";

test("severityFor keeps the page's thresholds", () => {
  expect(severityFor(25).label).toBe("Critical");
  expect(severityFor(20).label).toBe("Critical");
  expect(severityFor(19).label).toBe("High");
  expect(severityFor(12).label).toBe("High");
  expect(severityFor(11).label).toBe("Medium");
  expect(severityFor(6).label).toBe("Medium");
  expect(severityFor(5).label).toBe("Low");
});

test("analyzeRisk names the top risk, average mitigation and concentration", () => {
  const a = analyzeRisk(full);
  expect(a.topRisk.description).toBe("Fraud losses above 0.5% of volume");
  expect(a.topRisk.score).toBe(20);
  expect(a.avgMitigation).toBe(50);
  expect(a.criticalCount).toBe(1);
  expect(a.topCategory).toBe("Financial");
  expect(a.concentration).toBe(41); // 20 of 49
});

test("analyzeRisk handles missing scores without NaN", () => {
  const a = analyzeRisk({ risks: [{ description: "x" }] });
  expect(a.risks[0].score).toBe(0);
  expect(a.avgMitigation).toBe(0);
});
