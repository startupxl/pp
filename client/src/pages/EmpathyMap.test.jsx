import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/empathy_map";
import EmpathyMap from "./EmpathyMap";

const open = (fixture, planName) => renderFrameworkPage(EmpathyMap, { route: "empathy-map", type: "empathy_map", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: EmpathyMap,
  route: "empathy-map",
  type: "empathy_map",
  full,
  edit: {
    name: "editing Feels 1",
    run: async (s) => fireEvent.change(s.getByLabelText("Feels 1"), { target: { value: "Dreads board meetings" } }),
    paths: ["feels.0"],
    expect: (saved) => expect(saved.feels[0]).toBe("Dreads board meetings"),
  },
});

test("leads with the score and what the balance suggests", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Empathy score" });
  expect(answer).toHaveTextContent("92 / 100");
  expect(answer).toHaveTextContent("More pains than gains (3 vs 1).");
  expect(screen.queryByText(/Insight|pain-dominant|Deterministic/)).toBeNull();
});

test("removing the second of two identical notes keeps the first", async () => {
  open({ ...full, says: ["Loves it", "Loves it", "Wants exports"] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove Says 2" }));
  await wait();
  expect(lastSavedData().says).toEqual(["Loves it", "Wants exports"]);
  expectOriginalFieldsKept(full, lastSavedData(), ["says"]);
});

test("adding a pain appends it", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New pains"), { target: { value: "Audits drag on" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Pains" }));
  await wait();
  expect(lastSavedData().pains.at(-1)).toBe("Audits drag on");
});

test("the persona name saves as typed", async () => {
  open({});
  await frameReady();
  fireEvent.change(screen.getByLabelText("Who is this about?"), { target: { value: "Sam" } });
  await wait();
  expect(lastSavedData().personaName).toBe("Sam");
});

test("an area that isn't a list doesn't break the page", async () => {
  open({ says: "hello", feels: null });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});

test("the coach adds a note to the area it names", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_note", payload: { area: "gains", text: "Trusts the numbers" } }, "Add to the map");
  expect(lastSavedData().gains.at(-1)).toBe("Trusts the numbers");
});

test("the coach adds after a note stored as plain text", async () => {
  open({ ...full, gains: "Fewer late nights" }, "pro");
  await frameReady();
  await applyCoach({ type: "add_note", payload: { area: "gains", text: "Trusts the numbers" } }, "Add to the map");
  expect(lastSavedData().gains).toEqual(["Fewer late nights", "Trusts the numbers"]);
});
