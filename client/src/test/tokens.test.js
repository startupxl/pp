import { readFileSync } from "fs";
import path from "path";
import { test, expect } from "vitest";

const css = readFileSync(path.join(__dirname, "../index.css"), "utf8");
const main = readFileSync(path.join(__dirname, "../main.jsx"), "utf8");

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

test("index.css uses the marketing site's tokens", () => {
  expect(css).toContain("--color-accent: #444ce7");
  expect(css).toContain("--color-ink: #101828");
  expect(css).toContain("--color-bg-soft: #f9fafb");
});

test("fonts and icons are bundled, never loaded from Google", () => {
  expect(css).not.toContain("fonts.googleapis.com");
  expect(main).toContain("@fontsource-variable/inter");
  // Icons load in the base layer so Tailwind size and display classes win over the icon font's defaults.
  expect(css).toContain('@import "material-symbols/outlined.css" layer(base);');
  expect(main).not.toContain("material-symbols/outlined.css");
});
