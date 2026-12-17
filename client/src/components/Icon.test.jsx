import { render, screen } from "@testing-library/react";
import { test, expect } from "vitest";
import Icon from "./Icon";

test("an icon alone in a button names the button (old pages rely on this)", () => {
  render(<button type="button"><Icon name="delete_forever" /></button>);
  expect(screen.getByRole("button", { name: "delete forever" })).toBeInTheDocument();
});

test("an icon next to text stays silent, so the name is just the text", () => {
  render(<button type="button"><Icon name="add" /> Add node</button>);
  expect(screen.getByRole("button", { name: "Add node" })).toBeInTheDocument();
});

test("a labelled button keeps its label", () => {
  render(<button type="button" aria-label="Remove cost"><Icon name="close" /></button>);
  expect(screen.getByRole("button", { name: "Remove cost" })).toBeInTheDocument();
});

test("a decorative icon outside a control is hidden", () => {
  const { container } = render(<p><Icon name="flag" /> Riskiest assumption</p>);
  expect(container.querySelector(".material-symbols-outlined")).toHaveAttribute("aria-hidden", "true");
});
