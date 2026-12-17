import { screen, within, act, fireEvent } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { renderFrameworkPage, expectNoSaveOnOpen, expectOriginalFieldsKept, lastSavedData } from "../test/pageKit";
import { full, sparse } from "../fixtures/burn_rate";
import BurnRate from "./BurnRate";

const open = (fixture) => renderFrameworkPage(BurnRate, { route: "burn-rate", type: "burn_rate", fixture });
afterEach(() => vi.useRealTimers());

test("leads with the runway and the month cash runs out", async () => {
  open(full);
  const answer = await screen.findByRole("region", { name: "Runway" });
  expect(answer).toHaveTextContent("14.2 months");
  expect(answer).toHaveTextContent(/Cash runs out in [A-Z][a-z]{2} \d{4}/);
  expect(screen.getByRole("region", { name: "Net burn" })).toHaveTextContent("$41,600");
  expect(screen.getByRole("region", { name: "Costs" })).toHaveTextContent("$54,000");
});

test("shows what moves the runway most", async () => {
  open(full);
  const list = await screen.findByRole("list", { name: "What moves your runway most" });
  expect(within(list).getAllByRole("listitem").length).toBeGreaterThan(2);
  expect(list).toHaveTextContent("Drop Office rent");
  expect(list).toHaveTextContent(/\+\d+\.\d mo/);
});

test("an old document with only cash renders and says it isn't burning", async () => {
  open(sparse);
  expect(await screen.findByText("You're not burning cash")).toBeInTheDocument();
});

test("opening saves nothing", async () => {
  open(full);
  await screen.findByRole("region", { name: "Runway" });
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("changing revenue saves it and keeps every other field", async () => {
  open(full);
  await screen.findByRole("region", { name: "Runway" });
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.change(screen.getByRole("spinbutton", { name: /Monthly revenue/ }), { target: { value: "20000" } });
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.monthlyRevenue).toBe(20000);
  expectOriginalFieldsKept(full, saved, ["monthlyRevenue"]);
});

test("revenue growth is saved as a new optional field", async () => {
  open(full);
  await screen.findByRole("region", { name: "Runway" });
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.change(screen.getByRole("spinbutton", { name: /Revenue growth/ }), { target: { value: "4" } });
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.revenueGrowthPct).toBe(4);
  expectOriginalFieldsKept(full, saved);
});

test("editing one cost's amount changes only that cost", async () => {
  open(full);
  await screen.findByRole("region", { name: "Runway" });
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Ads amount" }), { target: { value: "3000" } });
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.variableCosts[0]).toEqual({ id: "v1", label: "Ads", amount: 3000 });
  expectOriginalFieldsKept(full, saved, ["variableCosts.0.amount"]);
});

test("adding a cost appends it to the right list", async () => {
  open(full);
  await screen.findByRole("region", { name: "Runway" });
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const form = screen.getByRole("form", { name: "Add a fixed cost" });
  fireEvent.change(within(form).getByRole("textbox", { name: "Cost name" }), { target: { value: "Insurance" } });
  fireEvent.change(within(form).getByRole("spinbutton", { name: "Amount a month" }), { target: { value: "300" } });
  fireEvent.submit(form);
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.fixedCosts.at(-1)).toMatchObject({ label: "Insurance", amount: 300 });
  expectOriginalFieldsKept(full, saved);
});
