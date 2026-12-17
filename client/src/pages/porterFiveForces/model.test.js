import { test, expect } from "vitest";
import { analyzeForces, verdictFor, intensityLabel } from "./model";
import { full } from "../../fixtures/porter_five_forces";

test("verdictFor reads the average pressure", () => {
  expect(verdictFor(30)).toBe("Attractive");
  expect(verdictFor(40)).toBe("Attractive");
  expect(verdictFor(50)).toBe("Moderate");
  expect(verdictFor(65)).toBe("Moderate");
  expect(verdictFor(80)).toBe("Tough");
});

test("analyzeForces keeps the page's attractiveness score and strongest force", () => {
  const a = analyzeForces(full);
  expect(a.avg).toBe(55);
  expect(a.attractiveness).toBe(45);
  expect(a.verdict).toBe("Moderate");
  expect(a.strongest.id).toBe("rivalry");
});

test("intensityLabel keeps the per-force bands", () => {
  expect(intensityLabel(70)).toBe("High");
  expect(intensityLabel(40)).toBe("Medium");
  expect(intensityLabel(39)).toBe("Low");
});
