import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/tell_show_tell";
import TellShowTell from "./TellShowTell";

const open = (fixture, planName) => renderFrameworkPage(TellShowTell, { route: "tell-show-tell", type: "tell_show_tell", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: TellShowTell,
  route: "tell-show-tell",
  type: "tell_show_tell",
  full,
  edit: {
    name: "ticking checklist item 2",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Social Proof Attached" })),
    paths: ["checklist.1.done"],
    expect: (saved) => expect(saved.checklist[1].done).toBe(false),
  },
});

test("leads with readiness", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Readiness" });
  expect(answer).toHaveTextContent("97%");
  expect(answer).toHaveTextContent("Ready to deliver.");
});

test("an empty talk says what's missing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Readiness" })).toHaveTextContent(/Still missing: a one-sentence hook/);
});

test("opening a talk with one agenda point doesn't save", async () => {
  open({ agendaPoints: ["Pricing"] });
  await frameReady();
  expect(screen.getByLabelText("Agenda point 1")).toHaveValue("Pricing");
  expect(screen.getByLabelText("Agenda point 2")).toHaveValue("");
  await wait();
  expectNoSaveOnOpen();
});

test("the coach fills the first empty takeaway", async () => {
  open({ ...full, takeaways: ["Reminders go out 24 hours before", "", ""] }, "pro");
  await frameReady();
  await applyCoach({ type: "add_takeaway", payload: { text: "Patients can rebook by text" } }, "Add as a takeaway");
  expect(lastSavedData().takeaways).toEqual(["Reminders go out 24 hours before", "Patients can rebook by text", ""]);
});

test("the coach adds to the evidence", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_evidence", payload: { text: "Quote from Dr Shah." } }, "Add to evidence");
  expect(lastSavedData().evidenceNotes).toBe(`${full.evidenceNotes}\n\nQuote from Dr Shah.`);
});
