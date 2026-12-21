import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/ice_scoring";
import IceScoring from "./IceScoring";

const open = (fixture, planName) => renderFrameworkPage(IceScoring, { route: "ice-scoring", type: "ice_scoring", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: IceScoring,
  route: "ice-scoring",
  type: "ice_scoring",
  full,
  edit: {
    name: "editing initiative 2's ease",
    run: async (s) => fireEvent.change(s.getByLabelText("Ease, initiative 2"), { target: { value: "4" } }),
    paths: ["initiatives.1.ease"],
    expect: (saved) => expect(saved.initiatives[1].ease).toBe(4),
  },
});

test("leads with the top idea, its score and the average", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Do this first" });
  expect(answer).toHaveTextContent("New landing page hero");
  expect(answer).toHaveTextContent("ICE score 504 of 1,000. Average 347.0.");
});

test("a score above 10 saves 10", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Impact, initiative 1"), { target: { value: "15" } });
  await wait();
  expect(lastSavedData().initiatives[0].impact).toBe(10);
});

test("the ranked list is highest first", async () => {
  open(full);
  await frameReady();
  const items = within(screen.getByRole("list", { name: "Ranked ideas" })).getAllByRole("listitem");
  expect(items.map((li) => li.textContent)).toEqual(["New landing page hero504", "Rebuild the API layer360", "Weekly LinkedIn posts324", "SOC 2 audit200"]);
});

test("adding an idea starts its scores at 5 and keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New initiative"), { target: { value: "Referral credit" } });
  fireEvent.click(screen.getByRole("button", { name: "Add initiative" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.initiatives.at(-1)).toMatchObject({ name: "Referral credit", detail: "", impact: 5, confidence: 5, ease: 5 });
  expect(saved.initiatives.slice(0, 4)).toEqual(full.initiatives);
});

test("removing one of two ideas with the same id removes only that position", async () => {
  open({ initiatives: [{ id: "x", name: "A", impact: 1, confidence: 1, ease: 1 }, { id: "x", name: "B", impact: 2, confidence: 2, ease: 2 }] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove initiative 2" }));
  await wait();
  expect(lastSavedData().initiatives.map((i) => i.name)).toEqual(["A"]);
});

test("with no ideas it asks for one", async () => {
  open({ initiatives: [] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Do this first" })).toHaveTextContent("Add an idea to score it.");
});

test("odd values: blank scores and a nameless idea render", async () => {
  open({ initiatives: [{ impact: "", confidence: null }, { name: "B", impact: "7", confidence: 5, ease: 5 }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
  expect(screen.getByRole("list", { name: "Ranked ideas" })).toHaveTextContent("Initiative 1");
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expectNoSaveOnOpen();
});

test("the coach adds an idea with its scores kept between 1 and 10", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_initiative", payload: { name: "Annual plan", impact: 12, confidence: "7", ease: 0 } }, "Add this idea");
  const saved = lastSavedData();
  expect(saved.initiatives.at(-1)).toMatchObject({ name: "Annual plan", impact: 10, confidence: 7, ease: 1 });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach idea with no name isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_initiative", payload: { name: " " } }, "Add this idea");
  expectNoSaveOnOpen();
});

test("a coach suggestion with numbers it can't read isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_initiative", payload: { name: "Annual plan", impact: "high", confidence: "8/10", ease: 5 } }, "Add this idea");
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});
