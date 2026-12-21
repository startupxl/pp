import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "vitest";
import { full } from "../../fixtures/market_gap";
import { analyzeMarketGap } from "./model";
import ProfileChart from "./ProfileChart";

const draw = (data) => {
  const { factors, rivals } = analyzeMarketGap(data);
  return render(<ProfileChart factors={factors} rivals={rivals} />).container;
};
const lines = (c) => [...c.querySelectorAll("path[data-line]")];

test("draws the plan, today and every rival, and names each one", () => {
  const c = draw(full);
  expect(lines(c).map((l) => l.dataset.line)).toEqual(["rival-0", "rival-1", "rival-2", "today", "plan"]);
  const legend = screen.getByRole("list", { name: "Lines on the chart" });
  expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Your plan", "You today", ...full.rivals]);
});

test("no two lines look alike without colour", () => {
  const c = draw(full);
  const looks = lines(c).map((l) => `${l.getAttribute("stroke-dasharray")}|${c.querySelector(`[data-mark="${l.dataset.line}"]`).dataset.shape}`);
  expect(new Set(looks).size).toBe(looks.length);
});

test("factors are numbered to match the list", () => {
  const c = draw(full);
  expect([...c.querySelectorAll("[data-tick]")].map((t) => t.textContent)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
});

test("a missing score breaks the line and draws no point", () => {
  const c = draw({ rivals: ["A"], factors: [{ name: "X", you: 5, rivals: [4] }, { name: "Y", you: 6, rivals: [""] }, { name: "Z", you: 7, rivals: [3] }] });
  const rival = c.querySelector('[data-line="rival-0"]').getAttribute("d");
  expect(rival.match(/M/g)).toHaveLength(2);
  expect(rival.match(/[ML]/g)).toHaveLength(2); // two scores, two points: the missing one isn't drawn at 0
  expect(c.querySelectorAll('[data-mark="rival-0"]')).toHaveLength(2);
  for (const l of lines(c)) expect(l.getAttribute("d")).not.toMatch(/NaN|undefined|null/);
});

test("says in words what the chart shows", () => {
  draw(full);
  expect(screen.getByRole("img")).toHaveAccessibleName("Scores from 0 to 10 on 8 factors. You stand apart from every rival you've scored on 1 today and 4 in your plan.");
});

test("pointing at a factor reads out its scores", () => {
  const c = draw(full);
  fireEvent.mouseEnter(c.querySelector('[data-hit="3"]'));
  expect(screen.getByText(/4\. Arrives before a night shift/).parentElement).toHaveTextContent(
    "4. Arrives before a night shift: your plan 9, you today 0, Supermarket ready meals 5, Big meal-kit brand 0, Delivery apps 2."
  );
});
