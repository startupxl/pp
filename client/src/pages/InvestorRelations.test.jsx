import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/investor_relations";
import InvestorRelations from "./InvestorRelations";

const open = (fixture, planName) => renderFrameworkPage(InvestorRelations, { route: "investor-relations", type: "investor_relations", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: InvestorRelations,
  route: "investor-relations",
  type: "investor_relations",
  full,
  edit: {
    name: "ticking The Ask",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "The Ask" })),
    paths: ["updateSections.2.done"],
    expect: (saved) => expect(saved.updateSections[2].done).toBe(true),
  },
});

test("leads with how ready the update is", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Investor update" });
  expect(answer).toHaveTextContent("67%");
  expect(answer).toHaveTextContent("2 of 3 sections done.");
  expect(screen.getByRole("region", { name: "Runway" })).toHaveTextContent("Healthy");
  expect(screen.getByRole("region", { name: "Founder ownership" })).toHaveTextContent("Dilution risk: moderate");
});

test("makes no claims it can't back up", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByText(/\bAI\b|Vault|Auto-generated|synced|Deterministic/)).toBeNull();
  expect(screen.getByText("Names only. Files aren't stored here.")).toBeInTheDocument();
});

test("runway can be edited and saves a number", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Runway (months)"), { target: { value: "5" } });
  await wait();
  expect(lastSavedData().runwayMonths).toBe(5);
  expect(screen.getByRole("region", { name: "Runway" })).toHaveTextContent("Critical: under 6 months");
});

test("editing an org in the log keeps every other field, including status", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Organisation, log entry 1"), { target: { value: "Blue Chip" } });
  await wait();
  expect(lastSavedData().activity[0]).toEqual({ ...full.activity[0], org: "Blue Chip" });
  expectOriginalFieldsKept(full, lastSavedData(), ["activity.0.org"]);
});

test("ownership that doesn't add up to 100 is flagged", async () => {
  open({ ...full, capTable: full.capTable.slice(0, 3) });
  await frameReady();
  expect(screen.getByText(/Adds up to 92%/)).toBeInTheDocument();
});

test("a blank runway and missing sections don't break the page", async () => {
  open({ runwayMonths: "", updateSections: undefined });
  await frameReady();
  expect(screen.getByRole("region", { name: "Investor update" })).toHaveTextContent("0%");
  expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined|critical/i);
});

test("the coach adds an update section", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_update_section", payload: { name: "Hiring", note: "Two engineers starting" } }, "Add to the update");
  expect(lastSavedData().updateSections.at(-1)).toMatchObject({ name: "Hiring", note: "Two engineers starting", done: false });
});

test("two log entries for the same investor have distinct names, and removing entry 2 keeps entry 1", async () => {
  const log = [{ id: "a1", name: "Sarah Chen", org: "Lumen", what: "Intro call", date: "Oct 2" }, { id: "a2", name: "Sarah Chen", org: "Lumen", what: "Term sheet", date: "Nov 9" }];
  renderFrameworkPage(InvestorRelations, { route: "investor-relations", type: "investor_relations", fixture: { ...full, activity: log } });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove log entry 2" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().activity).toEqual([log[0]]);
});
