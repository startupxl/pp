import { test, expect } from "vitest";
import fs from "fs";
import * as fontkit from "fontkit";
import { usedIcons } from "../scripts/icon-names.mjs";

const font = fontkit.create(fs.readFileSync("src/assets/icons.woff2"));

test("the icon font has every icon the app uses (if not: npm run icons)", () => {
  const missing = usedIcons().filter((name) => font.layout(name, ["liga"]).glyphs.length !== 1);
  expect(missing).toEqual([]);
});

test("filled icons still work, and the file stays small", () => {
  expect(Object.keys(font.variationAxes)).toEqual(["FILL"]);
  expect(fs.statSync("src/assets/icons.woff2").size).toBeLessThan(200_000);
});

test("icons under an older name, which the package's own list leaves out, are kept too", () => {
  for (const name of ["auto_awesome", "delete_forever"]) {
    expect(usedIcons()).toContain(name);
    expect(font.layout(name, ["liga"]).glyphs).toHaveLength(1);
  }
});
