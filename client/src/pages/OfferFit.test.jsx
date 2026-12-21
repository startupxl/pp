import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/offer_fit";
import OfferFit from "./OfferFit";

const open = async (fixture, planName) => {
  renderFrameworkPage(OfferFit, { route: "offer-fit", type: "offer_fit", fixture, planName });
  await frameReady();
};
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));
const region = (name) => screen.getByRole("region", { name });

standardPageTests({
  Page: OfferFit,
  route: "offer-fit",
  type: "offer_fit",
  full,
  edit: {
    name: "editing need 2",
    run: async (s) => fireEvent.change(s.getByLabelText("Need 2"), { target: { value: "Stop typing invoices" } }),
    paths: ["needs.1.need"],
    expect: (saved) => expect(saved.needs[1].need).toBe("Stop typing invoices"),
  },
});

test("leads with how many of the needs that matter most are answered", async () => {
  await open(full);
  expect(region("Needs that matter most, answered")).toHaveTextContent("3 of 5");
  expect(region("Biggest need you don't answer")).toHaveTextContent("See which drinks lose money");
  expect(region("Answers with proof")).toHaveTextContent("2 of 4");
  expect(screen.getByText("2 parts of your offer that nobody asked for.")).toBeInTheDocument();
});

test("with nothing rated 4 or 5 it counts every need", async () => {
  await open({ needs: [{ need: "A", matters: 3, answer: "yes" }, { need: "B", answer: "" }] });
  expect(region("Needs answered")).toHaveTextContent("1 of 2");
  expect(region("Needs answered")).toHaveTextContent("1 need isn't rated yet.");
});

test("rating a need and choosing its proof save", async () => {
  await open({ needs: [{ id: "a", need: "A", answer: "yes", proof: "none" }] });
  fireEvent.click(within(screen.getByRole("radiogroup", { name: "Matters, need 1" })).getByRole("radio", { name: "5 of 5" }));
  fireEvent.change(screen.getByLabelText("Proof it works for them, need 1"), { target: { value: "paid" } });
  await wait();
  expect(lastSavedData().needs[0]).toEqual({ id: "a", need: "A", answer: "yes", matters: 5, proof: "paid" });
  expect(region("Answers with proof")).toHaveTextContent("1 of 1");
});

test("an unknown proof shows as stored and doesn't count", async () => {
  await open({ needs: [{ need: "A", matters: 5, answer: "yes", proof: "survey" }] });
  expect(screen.getByLabelText("Proof it works for them, need 1")).toHaveDisplayValue("survey");
  expect(region("Answers with proof")).toHaveTextContent("0 of 1");
});

test("each need says in words whether it's answered", async () => {
  await open(full);
  const rows = within(screen.getByRole("list", { name: "Needs" })).getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("Answered");
  expect(rows[3]).toHaveTextContent("Not answered");
});

test("removing need 2 keeps the others", async () => {
  await open(full);
  fireEvent.click(screen.getByRole("button", { name: "Remove need 2" }));
  await wait();
  expect(lastSavedData().needs).toEqual(full.needs.filter((_, i) => i !== 1));
});

test("adding a need starts it unrated and unanswered", async () => {
  await open({});
  fireEvent.change(screen.getByLabelText("New need"), { target: { value: " Faster payroll " } });
  fireEvent.click(screen.getByRole("button", { name: "Add need" }));
  await wait();
  expect(lastSavedData().needs).toEqual([{ id: expect.any(String), need: "Faster payroll", matters: "", today: "", answer: "", proof: "none" }]);
});

test("odd stored values show and don't break the page", async () => {
  await open({ customer: 5, needs: [null, { need: "A", matters: "high", answer: 7, today: null }], extras: "one note" });
  expect(document.body.textContent).not.toMatch(/NaN|undefined|null|\[object/);
  expect(screen.getByDisplayValue("one note")).toBeInTheDocument();
  expect(screen.getByText("1 part of your offer that nobody asked for.")).toBeInTheDocument();
});

test("the coach can add a need", async () => {
  await open(full, "pro");
  await applyCoach({ type: "add_need", payload: { need: "Get paid by caterers sooner", matters: 4, today: "Chase by phone" } }, "Add this need");
  expect(lastSavedData().needs[6]).toMatchObject({ need: "Get paid by caterers sooner", matters: 4, today: "Chase by phone", answer: "", proof: "none" });
});

test("the coach adds an answer after what's there, and can't set proof", async () => {
  await open(full, "pro");
  await applyCoach({ type: "add_answer", payload: { need: " STOP typing in supplier invoices ", answer: "Suppliers can email us too", proof: "paid" } }, "Add this answer");
  expect(lastSavedData().needs[1]).toMatchObject({ answer: "Take a photo and we enter it. Suppliers can email us too", proof: "tried" });
  expectOriginalFieldsKept(full, lastSavedData(), ["needs.1.answer"]);
});

test.each([
  ["a rating it can't read", { type: "add_need", payload: { need: "X", matters: "high" } }, "Add this need"],
  ["a blank need", { type: "add_need", payload: { need: " ", matters: 3 } }, "Add this need"],
  ["a need that isn't on the list", { type: "add_answer", payload: { need: "Something else", answer: "Yes" } }, "Add this answer"],
  ["a blank answer", { type: "add_answer", payload: { need: "Stop typing in supplier invoices", answer: "" } }, "Add this answer"],
])("the coach is refused: %s", async (_, action, label) => {
  await open(full, "pro");
  await applyCoach(action, label);
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});

test("doesn't call a need the biggest until it's rated", async () => {
  await open({ needs: [{ need: "A", matters: 5, answer: "yes" }, { need: "B" }] });
  expect(region("Biggest need you don't answer")).toHaveTextContent("Rate your needs to find it.");
  fireEvent.change(screen.getByLabelText("What your offer does about it, need 2"), { target: { value: "yes" } });
  expect(region("Biggest need you don't answer")).toHaveTextContent("None. You answer them all.");
});

test("a rating it can't read shows as stored", async () => {
  await open({ needs: [{ need: "A", matters: "high" }] });
  expect(screen.getByText("Saved as: high")).toBeInTheDocument();
});
