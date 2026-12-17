import { test, expect } from "vitest";
import { classify, mix, readMix, CENTER } from "./model";
import { full } from "../../fixtures/three_horizons";

test("classify splits x into thirds", () => {
  expect(classify(0)).toBe("h1");
  expect(classify(33.33)).toBe("h1");
  expect(classify(33.34)).toBe("h2");
  expect(classify(66.66)).toBe("h2");
  expect(classify(66.67)).toBe("h3");
});

test("mix counts initiatives per horizon as percentages", () => {
  expect(mix(full.initiatives)).toEqual({ total: 5, h1: 40, h2: 40, h3: 20 });
  expect(mix([])).toEqual({ total: 0, h1: 0, h2: 0, h3: 0 });
});

test("readMix names the horizon furthest from its target", () => {
  expect(readMix({ total: 5, h1: 40, h2: 40, h3: 20 })).toBe("Too little in your current core (40% against 70%). Make sure today's business is funded.");
  expect(readMix({ total: 10, h1: 70, h2: 20, h3: 10 })).toBe("Your mix matches 70/20/10.");
  expect(readMix({ total: 0, h1: 0, h2: 0, h3: 0 })).toBe("Add initiatives to see your mix.");
});

test("column centres sit inside their horizon", () => {
  expect(classify(CENTER.h1)).toBe("h1");
  expect(classify(CENTER.h2)).toBe("h2");
  expect(classify(CENTER.h3)).toBe("h3");
});
