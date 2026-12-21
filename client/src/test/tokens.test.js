import { test, expect } from "vitest";

const files = import.meta.glob(["../**/*.{js,jsx}", "!../**/*.test.{js,jsx}"], { query: "?raw", import: "default", eager: true });
const OLD =
  /\b(?:bg|text|border|ring|divide|fill|stroke|from|to|via)-(?:on-surface|surface(?:-[a-z]+)*|on-primary|primary(?:-[a-z]+)*|secondary(?:-[a-z]+)*|on-secondary|tertiary|on-tertiary|outline(?:-variant)?|error(?:-container)?|on-error(?:-container)?|inverse-[a-z-]+|background|on-background)\b/;

test("no page or component uses the old colour names", () => {
  expect(Object.keys(files).length).toBeGreaterThan(100);
  const bad = Object.entries(files).filter(([, text]) => OLD.test(text)).map(([path, text]) => `${path}: ${text.match(OLD)[0]}`);
  expect(bad).toEqual([]);
});

test("nothing imports the old assist panel", () => {
  expect(Object.keys(files).filter((path) => /AIAssistPanel/.test(files[path]) || /AIAssistPanel/.test(path))).toEqual([]);
});
