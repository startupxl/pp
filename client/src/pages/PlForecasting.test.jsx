import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen, mockApi } from "../test/pageKit";
import { full } from "../fixtures/pl_forecasting";
import PlForecasting from "./PlForecasting";

const open = (fixture, planName) => renderFrameworkPage(PlForecasting, { route: "pl-forecasting", type: "pl_forecasting", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: PlForecasting,
  route: "pl-forecasting",
  type: "pl_forecasting",
  full,
  edit: {
    name: "editing the first cost's amount",
    run: async (s) => fireEvent.change(s.getByLabelText("Amount, cost line 1"), { target: { value: "24000" } }),
    paths: ["expenseLines.0.amount"],
    expect: (saved) => expect(saved.expenseLines[0].amount).toBe(24000),
  },
});

test("leads with the net margin against the target", async () => {
  open({});
  await frameReady();
  const answer = screen.getByRole("region", { name: "Net margin" });
  expect(answer).toHaveTextContent("65.8%");
  expect(answer).toHaveTextContent("Target 22%: on target");
  expect(screen.getByRole("img", { name: /Month 1 revenue \$42,000/ })).toBeInTheDocument();
  expect(screen.queryByText(/JAN|Deterministic/)).toBeNull();
  expect(screen.queryByRole("region", { name: /EBITDA/ })).toBeNull();
});

test("an unknown scenario shows Moderate and doesn't save", async () => {
  open({ ...full, scenario: "wild" });
  await frameReady();
  expect(screen.getByRole("radio", { name: /Moderate/ })).toBeChecked();
  await wait();
  expectNoSaveOnOpen();
});

test("choosing Aggressive saves only the scenario", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("radio", { name: /Aggressive/ }));
  await wait();
  expect(lastSavedData().scenario).toBe("aggressive");
  expectOriginalFieldsKept(full, lastSavedData(), ["scenario"]);
});

test("revenue lines can be renamed", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Name, revenue line 2"), { target: { value: "Setup fees" } });
  await wait();
  expect(lastSavedData().revenueLines[1]).toEqual({ id: "r2", label: "Setup fees", amount: 6500 });
});

test("the coach adds a cost line", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_line", payload: { kind: "expense", label: "Legal", amount: "900" } }, "Add this line");
  expect(lastSavedData().expenseLines.at(-1)).toMatchObject({ label: "Legal", amount: 900 });
});

test("the coach ignores an unknown kind of line", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_line", payload: { kind: "tax", label: "VAT", amount: 1 } }, "Add this line");
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
});

test("a new revenue line and a new cost line have distinct names", async () => {
  renderFrameworkPage(PlForecasting, { route: "pl-forecasting", type: "pl_forecasting", fixture: full });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add revenue" }));
  fireEvent.click(screen.getByRole("button", { name: "Add cost" }));
  const n = full.revenueLines.length + 1;
  expect(screen.getAllByRole("button", { name: `Remove revenue line ${n}` })).toHaveLength(1);
  expect(screen.getAllByRole("button", { name: `Remove cost line ${full.expenseLines.length + 1}` })).toHaveLength(1);
});
