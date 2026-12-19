import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/hiring_scorecard";
import HiringScorecard from "./HiringScorecard";

const open = (fixture, planName) => renderFrameworkPage(HiringScorecard, { route: "hiring-scorecard", type: "hiring_scorecard", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: HiringScorecard,
  route: "hiring-scorecard",
  type: "hiring_scorecard",
  full,
  edit: {
    name: "rating Cultural Fit 4",
    run: async (s) => fireEvent.click(within(s.getByRole("radiogroup", { name: "Rating, Cultural Fit" })).getByRole("radio", { name: "4 of 5" })),
    paths: ["criteria.1.rating"],
    expect: (saved) => expect(saved.criteria[1].rating).toBe(4),
  },
});

test("leads with the weighted score and whether interviewers agree", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Weighted score" });
  expect(answer).toHaveTextContent("8.0");
  expect(answer).toHaveTextContent("Interviewers average 7.8 / 10. They broadly agree.");
});

test("choosing No hire saves only the decision", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("radio", { name: "No hire" }));
  await wait();
  expect(lastSavedData().recommendation).toBe("no_hire");
  expectOriginalFieldsKept(full, lastSavedData(), ["recommendation"]);
});

test("an unknown decision checks nothing and doesn't save", async () => {
  open({ ...full, recommendation: "maybe" });
  await frameReady();
  const group = screen.getByRole("radiogroup", { name: "Decision" });
  expect(within(group).getAllByRole("radio").every((r) => !r.checked)).toBe(true);
  await wait();
  expectNoSaveOnOpen();
});

test("weights that don't add up to 100 are called out", async () => {
  open({ ...full, criteria: [{ id: "a", label: "Craft", weight: 60, rating: 3 }] });
  await frameReady();
  expect(screen.getByText("Weights add up to 60%")).toHaveClass("text-warn");
});

test("adding a criterion keeps the others", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New criterion"), { target: { value: "Communication" } });
  fireEvent.change(screen.getByLabelText("New criterion, weight"), { target: { value: "10" } });
  fireEvent.click(screen.getByRole("button", { name: "Add criterion" }));
  await wait();
  expect(lastSavedData().criteria.at(-1)).toMatchObject({ label: "Communication", weight: 10, rating: "" });
  expect(lastSavedData().criteria.slice(0, 3)).toEqual(full.criteria);
});

test("a criterion with no rating doesn't break the page", async () => {
  open({ criteria: [{ id: "a", label: "Craft", weight: "", rating: "" }], interviewers: [{ name: "A", score: "" }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

test("the coach adds a criterion", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_criterion", payload: { label: "Ownership", weight: "15" } }, "Add this criterion");
  expect(lastSavedData().criteria.at(-1)).toMatchObject({ label: "Ownership", weight: 15 });
});

test("the score says when some criteria aren't rated yet", async () => {
  open({ ...full, criteria: [...full.criteria, { id: "c4", label: "Communication", weight: 10, rating: "" }] });
  await frameReady();
  const answer = screen.getByRole("region", { name: "Weighted score" });
  expect(answer).toHaveTextContent("8.0");
  expect(answer).toHaveTextContent("Based on 3 of 4 criteria.");
});
