import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/market_gap";
import MarketGap from "./MarketGap";

const open = async (fixture, planName) => {
  renderFrameworkPage(MarketGap, { route: "market-gap", type: "market_gap", fixture, planName });
  await frameReady();
};
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));
const region = (name) => screen.getByRole("region", { name });
const set = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const one = (you, plan, rivals = [5]) => ({ rivals: ["A"], factors: [{ name: "Price", you, plan, rivals }] });

standardPageTests({
  Page: MarketGap,
  route: "market-gap",
  type: "market_gap",
  full,
  edit: {
    name: "editing factor 2's name",
    run: async () => set("Factor 2", "Menu size"),
    paths: ["factors.1.name"],
    expect: (saved) => expect(saved.factors[1].name).toBe("Menu size"),
  },
});

test("leads with how many factors the plan stands apart on, against today", async () => {
  await open(full);
  expect(region("Factors where your plan stands apart")).toHaveTextContent("4 of 8");
  expect(region("Factors where your plan stands apart")).toHaveTextContent("Today it's 1.");
  expect(region("Doing more of")).toHaveTextContent("Arrives before a night shift, Easy to skip a week");
  expect(region("Doing less of")).toHaveTextContent("Choice of dishes, Gift-style packaging, Printed recipe cards");
  expect(document.querySelector("[data-credit]")).toHaveTextContent("Mauborgne");
});

test("the factors counted as standing apart say so", async () => {
  await open(full);
  const rows = within(screen.getByRole("list", { name: "Factors" })).getAllByRole("listitem");
  expect(rows.map((r) => /Stands apart/.test(r.textContent))).toEqual([false, true, false, true, true, true, false, false]);
});

test("picking a move fills in a planned score", async () => {
  await open(full);
  set("Your move, factor 1", "drop");
  await wait();
  expect(lastSavedData().factors[0].plan).toBe(0);
  expect(screen.getByLabelText("Planned score, factor 1")).toHaveValue(0);
  set("Your move, factor 1", "keep");
  await wait();
  expect(lastSavedData().factors[0].plan).toBe("");
});

test("the move always agrees with the two scores", async () => {
  await open(full);
  expect(screen.getByLabelText("Your move, factor 2")).toHaveDisplayValue("Cut back");
  set("You today, factor 2", "3");
  expect(screen.getByLabelText("Your move, factor 2")).toHaveDisplayValue("Keep");
  set("Planned score, factor 2", "9");
  expect(screen.getByLabelText("Your move, factor 2")).toHaveDisplayValue("Raise");
});

test("only moves that make sense are offered", async () => {
  await open(full);
  const options = (label) => [...screen.getByLabelText(label).options].map((o) => o.textContent);
  expect(options("Your move, factor 4")).toEqual(["Keep", "Add"]);
  expect(options("Your move, factor 1")).toEqual(["Drop", "Cut back", "Keep", "Raise"]);
});

test("without your own score there's no move to pick", async () => {
  await open(one("", ""));
  expect(screen.queryByLabelText("Your move, factor 1")).toBeNull();
  expect(screen.getByText("Score yourself to pick a move.")).toBeInTheDocument();
});

test("scores stay from 0 to 10, and a cleared one goes back to not scored", async () => {
  await open(full);
  set("You today, factor 1", "14");
  set("Big meal-kit brand, factor 1", "");
  await wait();
  expect(lastSavedData().factors[0]).toMatchObject({ you: 10, rivals: [9, "", 3] });
});

test("removing rival 2 keeps the other rivals' scores", async () => {
  await open(full);
  fireEvent.click(screen.getByRole("button", { name: "Remove rival 2" }));
  await wait();
  expect(lastSavedData().rivals).toEqual(["Supermarket ready meals", "Delivery apps"]);
  expect(lastSavedData().factors.map((f) => f.rivals)).toEqual(full.factors.map((f) => [f.rivals[0], f.rivals[2]]));
});

test("a new rival starts unscored on every factor, up to three", async () => {
  // The 9 was left by an earlier rival that isn't listed any more.
  await open({ rivals: ["A", "B"], factors: [{ name: "X", you: 5, rivals: [1, 2, 9] }, { name: "Y", you: 5 }] });
  set("New rival", "C");
  fireEvent.click(screen.getByRole("button", { name: "Add rival" }));
  await wait();
  expect(lastSavedData()).toMatchObject({ rivals: ["A", "B", "C"], factors: [{ rivals: [1, 2, ""] }, { rivals: ["", "", ""] }] });
  expect(screen.queryByLabelText("New rival")).toBeNull();
  expect(screen.getByText("You can compare up to three rivals.")).toBeInTheDocument();
});

test("two rivals with the same name can both be scored", async () => {
  await open({ rivals: ["", ""], factors: [{ name: "X", you: 5, rivals: [1, 2] }] });
  set("Rival 2, factor 1", "7");
  await wait();
  expect(lastSavedData().factors[0].rivals).toEqual([1, 7]);
});

test("says so when nothing pays for the additions, or nothing is added", async () => {
  await open(one(5, 9));
  expect(screen.getByText("You're adding without cutting. Drop or cut back something buyers won't miss, to pay for it.")).toBeInTheDocument();
  set("Planned score, factor 1", "0");
  expect(screen.getByText("You're only cutting. Give buyers a new reason to choose you.")).toBeInTheDocument();
});

test("the chart waits for two scored factors", async () => {
  await open(one(5, 9));
  expect(screen.queryByRole("img", { name: /Scores from 0 to 10/ })).toBeNull();
  expect(screen.getByText("Score yourself and a rival on two or more factors to see the chart.")).toBeInTheDocument();
});

test("adding a factor starts it unscored", async () => {
  await open({ rivals: ["A", "B"] });
  set("New factor", " Opening hours ");
  fireEvent.click(screen.getByRole("button", { name: "Add factor" }));
  await wait();
  expect(lastSavedData().factors).toEqual([{ id: expect.any(String), name: "Opening hours", you: "", rivals: ["", ""], plan: "" }]);
});

test("odd stored values show and don't break the page", async () => {
  await open({ rivals: ["A", null], factors: [null, { name: 5, you: "25k", plan: 99, rivals: null }] });
  expect(document.body.textContent).not.toMatch(/NaN|undefined|null|\[object/);
  expect(screen.getByText("Saved as: 25k")).toBeInTheDocument();
});

test("the coach can add a factor and suggest a move", async () => {
  await open(full, "pro");
  await applyCoach({ type: "add_factor", payload: { name: "Reheats in a break room", you: 6 } }, "Add this factor");
  expect(lastSavedData().factors[8]).toMatchObject({ name: "Reheats in a break room", you: 6, rivals: ["", "", ""], plan: "" });
});

test("the coach can suggest a move for a factor on the list", async () => {
  await open(full, "pro");
  await applyCoach({ type: "suggest_move", payload: { factor: " LOW price ", move: "cut" } }, "Use this move");
  expect(lastSavedData().factors[0].plan).toBe(2);
  expectOriginalFieldsKept(full, lastSavedData(), ["factors.0.plan"]);
});

test.each([
  ["a score it can't read", { type: "add_factor", payload: { name: "X", you: "strong" } }, "Add this factor"],
  ["a factor already on the list", { type: "add_factor", payload: { name: "low price" } }, "Add this factor"],
  ["a move for a factor that isn't there", { type: "suggest_move", payload: { factor: "Colour", move: "cut" } }, "Use this move"],
  ["a move that doesn't exist", { type: "suggest_move", payload: { factor: "Low price", move: "toString" } }, "Use this move"],
  ["adding something you already offer", { type: "suggest_move", payload: { factor: "Low price", move: "add" } }, "Use this move"],
])("the coach is refused: %s", async (_, action, label) => {
  await open(full, "pro");
  await applyCoach(action, label);
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});

test("only claims to stand apart from the rivals you've scored", async () => {
  await open({ rivals: ["A", "B"], factors: [{ name: "X", you: 8, rivals: [2, ""] }, { name: "Y", you: 9, rivals: [3, ""] }] });
  expect(region("Factors where your plan stands apart")).toHaveTextContent("Apart means 3 points or more from every rival you've scored.");
  expect(screen.getByRole("img", { name: /You stand apart from every rival you've scored on 2 today/ })).toBeInTheDocument();
});

test("a coach move that's already chosen leaves your planned score alone", async () => {
  await open(one(4, 9), "pro");
  await applyCoach({ type: "suggest_move", payload: { factor: "Price", move: "raise" } }, "Use this move");
  await wait();
  expect(screen.getByLabelText("Planned score, factor 1")).toHaveValue(9);
  expectNoSaveOnOpen();
});

test("says how many factors aren't scored yet", async () => {
  await open({ rivals: ["A"], factors: [{ name: "X", you: 8, rivals: [2] }, { name: "Y", you: "", rivals: [3] }] });
  expect(region("Factors where your plan stands apart")).toHaveTextContent("1 not scored yet.");
});
