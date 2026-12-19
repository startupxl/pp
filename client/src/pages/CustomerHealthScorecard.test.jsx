import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/customer_health_scorecard";
import CustomerHealthScorecard from "./CustomerHealthScorecard";

const open = (fixture, planName) => renderFrameworkPage(CustomerHealthScorecard, { route: "customer-health-scorecard", type: "customer_health_scorecard", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: CustomerHealthScorecard,
  route: "customer-health-scorecard",
  type: "customer_health_scorecard",
  full,
  edit: {
    name: "editing Echo Systems' health",
    run: async (s) => fireEvent.change(s.getByLabelText("Health, Echo Systems"), { target: { value: "71" } }),
    paths: ["accounts.1.score"],
    expect: (saved) => expect(saved.accounts[1].score).toBe(71),
  },
});

test("leads with the revenue at risk", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Revenue at risk" });
  expect(answer).toHaveTextContent("$63,000");
  expect(answer).toHaveTextContent("2 critical accounts (health under 40). Average health 55.");
  expect(screen.getByRole("region", { name: "Renewals coming up" })).toHaveTextContent("$107,500");
  expect(screen.getByRole("region", { name: "Expansion pipeline" })).toHaveTextContent("$23,000");
});

test("every account field can be edited", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Next step, Nexus Cloud Corp"), { target: { value: "Renewal rescue plan" } });
  await wait();
  expect(lastSavedData().accounts[2]).toEqual({ ...full.accounts[2], nextStep: "Renewal rescue plan" });
  expectOriginalFieldsKept(full, lastSavedData(), ["accounts.2.nextStep"]);
});

test("a blank score says 'Not scored' and isn't counted", async () => {
  open({ ...full, accounts: [{ id: "x", name: "New Co", score: "", arr: 9000 }] });
  await frameReady();
  expect(screen.getByText("Not scored")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Revenue at risk" })).toHaveTextContent("No critical accounts.");
});

test("editing a renewal's status keeps every other field", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Status, renewal 1"), { target: { value: "Signed" } });
  await wait();
  expect(lastSavedData().renewals[0]).toEqual({ ...full.renewals[0], status: "Signed" });
});

test("an expansion type outside the list is shown as stored and opening doesn't save", async () => {
  open({ ...full, expansions: [{ id: "e9", name: "Orbit", amount: 1, trigger: "", type: "Partner" }] });
  await frameReady();
  expect(screen.getByLabelText("Type, expansion idea 1")).toHaveValue("Partner");
  await wait();
  expectNoSaveOnOpen();
});

test("adding an account starts it as not scored", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add account" }));
  await wait();
  expect(lastSavedData().accounts).toHaveLength(5);
  expect(lastSavedData().accounts.at(-1).score).toBe("");
});

test("missing amounts don't break the page", async () => {
  open({ accounts: [{ name: "A", score: 10 }], renewals: [{}], expansions: [{ amount: "x" }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});

test("the coach adds an account", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_account", payload: { name: "Pine Labs", score: "55", arr: 30000, nextStep: "Kickoff" } }, "Add this account");
  expect(lastSavedData().accounts.at(-1)).toMatchObject({ name: "Pine Labs", score: 55, arr: 30000, nextStep: "Kickoff" });
});

test("the same account in renewals and expansion has distinct field names", async () => {
  open({ ...full, renewals: [{ id: "r", name: "Acme", amount: 1, date: "", status: "" }], expansions: [{ id: "e", name: "Acme", amount: 2, trigger: "", type: "Upsell" }] });
  await frameReady();
  expect(screen.getByLabelText("Amount, renewal 1")).toBeInTheDocument();
  expect(screen.getByLabelText("Amount, expansion idea 1")).toBeInTheDocument();
});

test("clearing a health score saves it as not scored", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Health, Echo Systems"), { target: { value: "" } });
  await wait();
  expect(lastSavedData().accounts[1].score).toBe("");
  expect(screen.getByText("Not scored")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Health, Echo Systems"), { target: { value: "70" } });
  await wait();
  expect(lastSavedData().accounts[1].score).toBe(70);
});
