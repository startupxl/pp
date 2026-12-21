import { test, expect } from "vitest";

const sources = import.meta.glob(["./*.jsx", "../components/**/*.jsx", "!../**/*.test.jsx"], { query: "?raw", import: "default", eager: true });

// Undo recognises a removal by its button's name, so a cross with another name would lose it.
test("every cross that removes a row is named Remove or Delete", () => {
  const wrong = [];
  let found = 0;
  for (const [path, text] of Object.entries(sources)) {
    for (const [button] of text.matchAll(/<button\b(?:(?!<\/button>)[\s\S])*?<Icon name="close"/g)) {
      if (/Exit|Close|Hide|Dismiss|label=\{label\}|onClose|onExit|onHide/.test(button)) continue;
      found += 1;
      if (!/aria-label=(\{`|")(Remove|Delete) /.test(button)) wrong.push(`${path}: ${button.slice(0, 160)}`);
    }
    for (const [button] of text.matchAll(/<RemoveButton label=.{0,12}/g)) if (!/label=(\{`|")(Remove|Delete) /.test(button) && !/label=\{label/.test(button)) wrong.push(`${path}: ${button}`);
  }
  expect(found).toBeGreaterThan(40);
  expect(wrong).toEqual([]);
});
