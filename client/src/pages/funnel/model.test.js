import { test, expect } from "vitest";
import { analyzeFunnel, defaultData } from "./model";

test("the defaults: overall, bottleneck and top source", () => {
  const a = analyzeFunnel(defaultData());
  expect(a.overallConversion).toBeCloseTo(0.968, 3);
  expect(a.bottleneck.label).toBe("Screened");
  expect(a.bottleneck.conversion).toBeCloseTo(11.94, 2);
  expect(a.topSource.name).toMatch(/^LinkedIn/);
  expect(a.topSource.pct).toBeCloseTo(45.7, 1);
});

test("a blank count after a stage of 0 gives null conversion and no NaN", () => {
  const a = analyzeFunnel({ stages: [{ label: "A", count: 0 }, { label: "B", count: "" }], sources: [{ name: "x", count: "" }] });
  expect(a.withConversion[1].conversion).toBeNull();
  expect(a.overallConversion).toBe(0);
  expect(Number.isNaN(a.withPct[0].pct)).toBe(false);
});

test("the top source is compared as a number", () => {
  const a = analyzeFunnel({ stages: [], sources: [{ name: "a", count: "9" }, { name: "b", count: "10" }] });
  expect(a.topSource.name).toBe("b");
});

test("an empty first stage doesn't hide the real biggest drop", () => {
  const a = analyzeFunnel({ stages: [{ label: "Applied", count: 0 }, { label: "Screened", count: 148 }, { label: "Interviewed", count: 41 }, { label: "Hired", count: 12 }] });
  expect(a.bottleneck.label).toBe("Interviewed");
  expect(a.bottleneck.conversion).toBeCloseTo(27.7, 1);
});
