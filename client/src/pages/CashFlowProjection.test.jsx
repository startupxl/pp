import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/cash_flow_projection";
import CashFlowProjection from "./CashFlowProjection";

const open = (fixture, planName) => renderFrameworkPage(CashFlowProjection, { route: "cash-flow-projection", type: "cash_flow_projection", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: CashFlowProjection,
  route: "cash-flow-projection",
  type: "cash_flow_projection",
  full,
  edit: {
    name: "editing October's money out",
    run: async (s) => fireEvent.change(s.getByLabelText("Money out, Oct"), { target: { value: "23000" } }),
    paths: ["months.2.outflow"],
    expect: (saved) => expect(saved.months[2].outflow).toBe(23000),
  },
});

test("leads with the month cash drops below the floor", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Cash outlook" });
  expect(answer).toHaveTextContent("Below your floor in Oct");
  expect(answer).toHaveTextContent("$11,070");
  expect(screen.getAllByText("Low cash").length).toBeGreaterThan(0);
  expect(screen.queryByText(/Deterministic|Sensitivity Analysis/)).toBeNull();
});

test("with no low month it shows the ending balance", async () => {
  open({});
  await frameReady();
  const answer = screen.getByRole("region", { name: "Cash outlook" });
  expect(answer).toHaveTextContent("$17,900");
  expect(answer).toHaveTextContent("Stays above your $5,000 floor");
});

test("removing the second of two months with the same name keeps the first", async () => {
  open({ ...full, months: [{ id: "a", label: "Sep", inflow: 1, outflow: 1 }, { id: "b", label: "Sep", inflow: 2, outflow: 2 }] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove month 2" }));
  await wait();
  expect(lastSavedData().months.map((m) => m.id)).toEqual(["a"]);
});

test("adding a month saves numbers and marks it as a forecast", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New month"), { target: { value: "Jan" } });
  fireEvent.change(screen.getByLabelText("New month, money in"), { target: { value: "17000" } });
  fireEvent.change(screen.getByLabelText("New month, money out"), { target: { value: "12000" } });
  fireEvent.click(screen.getByRole("button", { name: "Add month" }));
  await wait();
  expect(lastSavedData().months.at(-1)).toMatchObject({ label: "Jan", inflow: 17000, outflow: 12000, forecast: true });
  expectOriginalFieldsKept(full, lastSavedData(), ["months"]);
});

test("a blank month name adds nothing", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add month" }));
  await wait();
  expectNoSaveOnOpen();
});

test("a document with no spending shows no run-out, never Infinity", async () => {
  open({ startingBalance: 1000, months: [{ id: "a", label: "Jan", inflow: 500, outflow: 0 }] });
  await frameReady();
  expect(screen.getByRole("region", { name: "What if" })).toHaveTextContent("No run-out");
  expect(document.body.textContent).not.toMatch(/Infinity/);
});

test("odd stored numbers don't break the page", async () => {
  open({ startingBalance: "", months: [{ label: "Jan", inflow: "" }], lowCashThreshold: null });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined/);
});

test("the coach adds a month", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_month", payload: { label: "Jan", inflow: "18000", outflow: 12500 } }, "Add this month");
  expect(lastSavedData().months.at(-1)).toMatchObject({ label: "Jan", inflow: 18000, outflow: 12500, forecast: true });
});
