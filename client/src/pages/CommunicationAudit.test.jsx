import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/communication_audit";
import CommunicationAudit from "./CommunicationAudit";
import { act } from "@testing-library/react";

const open = (fixture, planName) => renderFrameworkPage(CommunicationAudit, { route: "communication-audit", type: "communication_audit", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: CommunicationAudit,
  route: "communication-audit",
  type: "communication_audit",
  full,
  edit: {
    name: "marking rewrite 2 applied",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Applied, In order to get started" })),
    paths: ["rewrites.1.applied"],
    expect: (saved) => expect(saved.rewrites[1].applied).toBe(true),
  },
});

test("leads with the overall score and the weakest area", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Overall" });
  expect(answer).toHaveTextContent("72 / 100");
  expect(answer).toHaveTextContent("Weakest: Conciseness");
  expect(screen.queryByText(/Insight Engine/)).toBeNull();
});

test("moving the clarity slider saves a number", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("slider", { name: "Clarity score" }), { target: { value: "91" } });
  await wait();
  expect(lastSavedData().scores.clarity).toBe(91);
  expectOriginalFieldsKept(full, lastSavedData(), ["scores.clarity"]);
});

test("removing the second of two same-text phrases keeps the first", async () => {
  open(full);
  await frameReady();
  const removes = screen.getAllByRole("button", { name: "Remove seamless" });
  fireEvent.click(removes[1]);
  await wait();
  expect(lastSavedData().redundantTerms.map((t) => t.id)).toEqual(["t1", "t2"]);
});

test("adding a phrase saves its count as a number", async () => {
  open(full);
  await frameReady();
  const form = screen.getByRole("form", { name: "Add a repeated phrase" });
  fireEvent.change(within(form).getByLabelText("Phrase"), { target: { value: "leverage" } });
  fireEvent.change(within(form).getByLabelText("Times used"), { target: { value: "3" } });
  fireEvent.click(within(form).getByRole("button", { name: "Add phrase" }));
  await wait();
  expect(lastSavedData().redundantTerms.at(-1)).toMatchObject({ term: "leverage", count: 3 });
});

test("the coach tracks a phrase with a count of 1 by default", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_term", payload: { term: "robust" } }, "Track this phrase");
  expect(lastSavedData().redundantTerms.at(-1)).toMatchObject({ term: "robust", count: 1 });
});

test("the coach adds a rewrite", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_rewrite", payload: { original: "utilise", rewrite: "use" } }, "Add this rewrite");
  expect(lastSavedData().rewrites.at(-1)).toMatchObject({ original: "utilise", rewrite: "use", applied: false });
});

test("a blank score says it isn't scored instead of showing 0", async () => {
  open({ ...full, scores: { clarity: "", tone: 80, conciseness: 60 } });
  await frameReady();
  const row = screen.getByRole("slider", { name: "Clarity score" }).closest("div");
  expect(row).toHaveTextContent("Not scored");
  expect(row).not.toHaveTextContent(/\b0\b/);
});
