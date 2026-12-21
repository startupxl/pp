import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/lead_management";
import LeadManagement from "./LeadManagement";

const open = (fixture, planName) => renderFrameworkPage(LeadManagement, { route: "lead-management", type: "lead_management", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: LeadManagement,
  route: "lead-management",
  type: "lead_management",
  full,
  edit: {
    name: "editing lead 2's next step",
    run: async (s) => fireEvent.change(s.getByLabelText("Next step, lead 2"), { target: { value: "Book a demo" } }),
    paths: ["leads.1.nextAction"],
    expect: (saved) => expect(saved.leads[1].nextAction).toBe("Book a demo"),
  },
});

test("leads with the hot count and the top source", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Hot leads" });
  expect(answer).toHaveTextContent("2");
  expect(answer).toHaveTextContent("4 leads in total. Top source: Referral.");
  expect(within(screen.getByRole("list", { name: "Leads by source" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["LinkedIn1", "Referral2", "Organic1", "Other0"]);
});

test("a status and source outside the lists show as stored, and opening doesn't save", async () => {
  open({ leads: [{ name: "Ana", status: "Lukewarm", source: "Podcast" }] });
  await frameReady();
  expect(screen.getByLabelText("Status, lead 1")).toHaveValue("Lukewarm");
  expect(screen.getByLabelText("Source, lead 1")).toHaveValue("Podcast");
  expect(screen.getByRole("region", { name: "Hot leads" })).toHaveTextContent("1 lead in total.");
  expect(document.body.textContent).not.toMatch(/NaN|undefined|\[object|Top source/);
  await wait();
  expectNoSaveOnOpen();
});

test("adding a lead starts it Warm with no source chosen, and keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add lead" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.leads.at(-1)).toMatchObject({ name: "", company: "", status: "Warm", source: "", nextAction: "" });
  expect(saved.leads.slice(0, 4)).toEqual(full.leads);
});

test("no leads asks for the first one", async () => {
  open({ leads: [] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Hot leads" })).toHaveTextContent("Add your first lead.");
});

test("the coach adds a lead as Warm and keeps a source outside the list", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_lead", payload: { name: "Lee Chan", company: "Orbit", source: "Podcast", nextAction: "Say thanks" } }, "Add this lead");
  const saved = lastSavedData();
  expect(saved.leads.at(-1)).toMatchObject({ name: "Lee Chan", company: "Orbit", status: "Warm", source: "Podcast", nextAction: "Say thanks" });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach lead with no name isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_lead", payload: { company: "Orbit" } }, "Add this lead");
  expectNoSaveOnOpen();
});

test("sources outside the list are counted, and a smaller listed source isn't called the top one", async () => {
  open({ leads: [{ source: "Podcast" }, { source: "Podcast" }, { source: "Podcast" }, { source: "Referral" }] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Hot leads" })).toHaveTextContent("Top source: Podcast.");
  expect(within(screen.getByRole("list", { name: "Leads by source" })).getAllByRole("listitem").at(-1)).toHaveTextContent("Not listed3");
});
