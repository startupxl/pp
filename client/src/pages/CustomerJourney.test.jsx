import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen, mockApi } from "../test/pageKit";
import { full } from "../fixtures/customer_journey";
import CustomerJourney from "./CustomerJourney";

const open = (fixture, planName) => renderFrameworkPage(CustomerJourney, { route: "customer-journey", type: "customer_journey", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: CustomerJourney,
  route: "customer-journey",
  type: "customer_journey",
  full,
  edit: {
    name: "moving Onboarding friction to 60",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Friction, Onboarding" }), { target: { value: "60" } }),
    paths: ["stages.3.friction"],
    expect: (saved) => expect(saved.stages[3].friction).toBe(60),
  },
});

test("leads with journey health and the stage with most friction", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Journey health" });
  expect(answer).toHaveTextContent("67 / 100");
  expect(answer).toHaveTextContent("Most friction: Onboarding (65%).");
  expect(screen.getByRole("list", { name: "Friction by stage" })).toHaveTextContent("High friction");
});

test("an empty document shows the five starting stages and doesn't save", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Journey health" })).toHaveTextContent("80 / 100");
  expect(screen.getByRole("slider", { name: "Friction, Retention" })).toBeInTheDocument();
  await wait();
  expectNoSaveOnOpen();
});

test("adding an action to Purchase saves only that stage's actions", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New actions, purchase"), { target: { value: "Asks for an invoice" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Actions, Purchase" }));
  await wait();
  expect(lastSavedData().stages[2].actions).toEqual(["Enters card details", "Asks for an invoice"]);
  expectOriginalFieldsKept(full, lastSavedData(), ["stages.2.actions"]);
});

test("a stage with no lists and blank friction doesn't break the page", async () => {
  open({ stages: [{ name: "Trial", friction: "" }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});

test("the coach adds a touchpoint to the stage it names", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_stage", payload: { stage: " onboarding ", kind: "touchpoint", text: "In-app checklist" } }, "Add to this stage");
  expect(lastSavedData().stages[3].touchpoints.at(-1)).toBe("In-app checklist");
});

test("the coach ignores a stage that isn't there", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_stage", payload: { stage: "Advocacy", kind: "action", text: "x" } }, "Add to this stage");
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
});

test("the coach adds after touchpoints stored as plain text", async () => {
  open({ ...full, stages: full.stages.map((s) => (s.name.trim().toLowerCase() === "onboarding" ? { ...s, touchpoints: "Welcome email" } : s)) }, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_stage", payload: { stage: "onboarding", kind: "touchpoint", text: "In-app checklist" } }, "Add to this stage");
  const stage = lastSavedData().stages.find((s) => s.name.trim().toLowerCase() === "onboarding");
  expect(stage.touchpoints).toEqual(["Welcome email", "In-app checklist"]);
});
