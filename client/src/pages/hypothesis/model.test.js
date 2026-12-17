import { test, expect } from "vitest";
import { computeConfidence, confidenceLabel, statusLabel } from "./model";
import { full } from "../../fixtures/hypothesis";

test("confidence keeps the page's weighting", () => {
  expect(computeConfidence(full.assumptions, full.evidence)).toBe(61); // 2/3 × 65 + 2/4 × 35
  expect(computeConfidence([], [])).toBe(0);
});

test("labels in sentence case", () => {
  expect(confidenceLabel(80)).toBe("High confidence");
  expect(confidenceLabel(50)).toBe("Moderate confidence");
  expect(confidenceLabel(10)).toBe("Low confidence");
  expect(confidenceLabel(0)).toBe("Not yet assessed");
  expect(statusLabel("validated")).toBe("Validated");
  expect(statusLabel(undefined)).toBe("In validation");
});
