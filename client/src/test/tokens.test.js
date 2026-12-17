import { readFileSync } from "fs";
import path from "path";
import { test, expect } from "vitest";

const css = readFileSync(path.join(__dirname, "../index.css"), "utf8");
const main = readFileSync(path.join(__dirname, "../main.jsx"), "utf8");

test("index.css uses the marketing site's tokens", () => {
  expect(css).toContain("--color-accent: #444ce7");
  expect(css).toContain("--color-ink: #101828");
  expect(css).toContain("--color-bg-soft: #f9fafb");
});

test("old token names still exist so unmigrated pages keep rendering", () => {
  expect(css).toContain("--color-primary:");
  expect(css).toContain("--color-on-surface-variant:");
});

test("fonts and icons are bundled, never loaded from Google", () => {
  expect(css).not.toContain("fonts.googleapis.com");
  expect(main).toContain("@fontsource-variable/inter");
  // Icons load in the base layer so Tailwind size and display classes win over the icon font's defaults.
  expect(css).toContain('@import "material-symbols/outlined.css" layer(base);');
  expect(main).not.toContain("material-symbols/outlined.css");
});
