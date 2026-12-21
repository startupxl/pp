import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/moscow_prioritization";
import MoscowPrioritization from "./MoscowPrioritization";

const open = (fixture, planName) => renderFrameworkPage(MoscowPrioritization, { route: "moscow-prioritization", type: "moscow_prioritization", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: MoscowPrioritization,
  route: "moscow-prioritization",
  type: "moscow_prioritization",
  full,
  edit: {
    name: "moving item 3 to Should have",
    run: async (s) => fireEvent.change(s.getByLabelText("Priority, item 3"), { target: { value: "should" } }),
    paths: ["tasks.2.column"],
    expect: (saved) => expect(saved.tasks[2].column).toBe("should"),
  },
});

test("leads with the must-have share and what to do about it", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Must-have share" });
  expect(answer).toHaveTextContent("65%");
  expect(answer).toHaveTextContent("Must haves take 65% of the hours. Move some down or cut scope.");
  expect(screen.getByRole("region", { name: "Total hours" })).toHaveTextContent("255");
});

test("a moved item appears in its new column and keeps focus", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Priority, item 3"), { target: { value: "should" } });
  const should = screen.getByRole("region", { name: "Should have" });
  expect(within(should).getByLabelText("Item 3")).toHaveValue("Dark mode");
  expect(screen.getByLabelText("Priority, item 3")).toHaveFocus();
});

test("an item with an unknown priority stays visible", async () => {
  open({ tasks: [{ id: "a", column: "later", title: "Offline mode", hours: "" }] });
  await frameReady();
  const other = screen.getByRole("region", { name: "Other priority" });
  expect(within(other).getByLabelText("Item 1")).toHaveValue("Offline mode");
  expect(screen.getByLabelText("Priority, item 1")).toHaveValue("later");
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
  await wait();
  expectNoSaveOnOpen();
});

test("there's no Other priority group when every priority is known", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByRole("region", { name: "Other priority" })).toBeNull();
});

test("adding a must have saves General when the category is blank", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New must have"), { target: { value: "Audit log" } });
  fireEvent.change(screen.getByLabelText("New must have, hours"), { target: { value: "16" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Must have" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.tasks.at(-1)).toMatchObject({ column: "must", category: "General", title: "Audit log", hours: 16 });
  expect(saved.tasks.slice(0, 5)).toEqual(full.tasks);
});

test("removing item 2 keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove item 2" }));
  await wait();
  expect(lastSavedData().tasks).toEqual(full.tasks.filter((_, i) => i !== 1));
});

test("with no hours it asks for them instead of calling the scope balanced", async () => {
  open({ tasks: [] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Must-have share" })).toHaveTextContent("Add items with hours to see how much of the work is must-have.");
});

test("the coach adds an item, and rejects an unknown priority", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_task", payload: { title: "Export to CSV", column: "could", category: "", hours: "12" } }, "Add this item");
  const saved = lastSavedData();
  expect(saved.tasks.at(-1)).toMatchObject({ title: "Export to CSV", column: "could", category: "General", hours: 12 });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach item with an unknown priority isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_task", payload: { title: "X", column: "toString" } }, "Add this item");
  expectNoSaveOnOpen();
});

test("a coach suggestion with numbers it can't read isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_task", payload: { title: "Export to CSV", column: "could", hours: "8 hours" } }, "Add this item");
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});
