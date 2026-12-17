import { render } from "@testing-library/react";
import { test, expect } from "vitest";
import Glyph from "./Glyph.jsx";
import { GLYPH_KINDS } from "./frameworkMeta.js";

test("every glyph kind draws a decorative SVG at the given size", () => {
  for (const kind of GLYPH_KINDS) {
    const { container, unmount } = render(<Glyph kind={kind} size={40} />);
    const svg = container.querySelector("svg");
    expect(svg, kind).toBeTruthy();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("width")).toBe("40");
    expect(svg.querySelectorAll("path, rect, circle, line, polyline, polygon").length, kind).toBeGreaterThan(0);
    unmount();
  }
});

test("an unknown kind falls back to the canvas glyph", () => {
  const { container } = render(<Glyph kind="nope" />);
  expect(container.querySelector("svg")).toBeTruthy();
});
