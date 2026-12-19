import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen, mockApi } from "../test/pageKit";
import { full } from "../fixtures/compliance_hub";
import ComplianceHub from "./ComplianceHub";

const open = (fixture, planName) => renderFrameworkPage(ComplianceHub, { route: "compliance-hub", type: "compliance_hub", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: ComplianceHub,
  route: "compliance-hub",
  type: "compliance_hub",
  full,
  edit: {
    name: "ticking Vendor risk assessment",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Vendor risk assessment" })),
    paths: ["frameworks.0.items.2.done"],
    expect: (saved) => expect(saved.frameworks[0].items[2].done).toBe(true),
  },
});

test("leads with audit readiness", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Audit readiness" });
  expect(answer).toHaveTextContent("57%");
  expect(answer).toHaveTextContent("4 of 7 controls done. 1 deadline overdue.");
  expect(screen.queryByText(/Vault/)).toBeNull();
  expect(screen.getByText("Names only. Files aren't stored here.")).toBeInTheDocument();
});

test("an unknown urgency is shown as stored", async () => {
  open({ ...full, deadlines: [{ id: "x", label: "Pen test", urgency: "Someday" }] });
  await frameReady();
  expect(screen.getByLabelText("Urgency, Pen test")).toHaveValue("Someday");
  await wait();
  expectNoSaveOnOpen();
});

test("removing framework 1 keeps framework 2 and the documents", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove framework 1" }));
  await wait();
  expect(lastSavedData().frameworks).toEqual([full.frameworks[1]]);
  expect(lastSavedData().documents).toEqual(full.documents);
});

test("a framework without controls can still take one", async () => {
  open({ ...full, frameworks: [{ id: "iso", name: "ISO 27001" }] });
  await frameReady();
  fireEvent.change(screen.getByLabelText("New controls, iso 27001"), { target: { value: "Asset inventory" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Controls, ISO 27001" }));
  await wait();
  expect(lastSavedData().frameworks[0]).toMatchObject({ id: "iso", name: "ISO 27001", items: [{ label: "Asset inventory", done: false }] });
});

test("adding a framework starts it with no controls", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New framework"), { target: { value: "HIPAA" } });
  fireEvent.click(screen.getByRole("button", { name: "Add framework" }));
  await wait();
  expect(lastSavedData().frameworks.at(-1)).toMatchObject({ name: "HIPAA", subtitle: "", items: [] });
  expectOriginalFieldsKept(full, lastSavedData(), ["frameworks"]);
});

test("changing urgency saves the stored spelling", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Urgency, SOC 2 audit kickoff"), { target: { value: "Next 7 Days" } });
  await wait();
  expect(lastSavedData().deadlines[2]).toEqual({ id: "dl3", label: "SOC 2 audit kickoff", urgency: "Next 7 Days" });
});

test("the coach adds a control to the framework it names", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_control", payload: { framework: "gdpr ", label: "Breach notification runbook" } }, "Add to this checklist");
  expect(lastSavedData().frameworks[1].items.at(-1)).toMatchObject({ label: "Breach notification runbook", done: false });
});

test("the coach ignores a framework that isn't there", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_control", payload: { framework: "PCI", label: "x" } }, "Add to this checklist");
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
});
