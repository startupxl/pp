import { test, expect } from "vitest";
import { computeSizing, fmt, sizeWarning } from "./model";
import { full } from "../../fixtures/market_sizing";

test("computeSizing keeps the page's shares and classification", () => {
  const s = computeSizing(full);
  expect(s.samOfTamPct).toBe(25);
  expect(s.somOfSamPct).toBe(5);
  expect(s.classification).toBe("Realistic");
  expect(s.viability).toBe(70);
});

test("aggressive above 15% of SAM, highly aggressive above 30%", () => {
  expect(computeSizing({ tam: 100, sam: 100, som: 20 }).classification).toBe("Aggressive");
  expect(computeSizing({ tam: 100, sam: 100, som: 40 }).classification).toBe("Highly aggressive");
  expect(computeSizing({ tam: 0, sam: 0, som: 0 }).classification).toBe("Incomplete");
});

test("fmt shortens large numbers", () => {
  expect(fmt(240000000)).toBe("$240.0M");
  expect(fmt(1200000000)).toBe("$1.2B");
  expect(fmt(0)).toBe("$0");
});

test("sizeWarning catches nested markets that are bigger than their parent", () => {
  expect(sizeWarning({ tam: 100, sam: 200, som: 10 })).toBe("Serviceable market can't be bigger than the total market.");
  expect(sizeWarning({ tam: 100, sam: 50, som: 60 })).toBe("Obtainable share can't be bigger than the serviceable market.");
  expect(sizeWarning(full)).toBe(null);
});
