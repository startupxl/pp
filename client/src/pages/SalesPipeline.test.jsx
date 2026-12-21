import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/sales_pipeline";
import SalesPipeline from "./SalesPipeline";

const open = (fixture, planName) => renderFrameworkPage(SalesPipeline, { route: "sales-pipeline", type: "sales_pipeline", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: SalesPipeline,
  route: "sales-pipeline",
  type: "sales_pipeline",
  full,
  edit: {
    name: "moving deal 2 to Proposal",
    run: async (s) => fireEvent.change(s.getByLabelText("Stage, deal 2"), { target: { value: "proposal" } }),
    paths: ["deals.1.stage"],
    expect: (saved) => expect(saved.deals[1].stage).toBe("proposal"),
  },
});

test("leads with the weighted forecast, open and closed totals", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Weighted forecast" });
  expect(answer).toHaveTextContent("$423,900");
  expect(answer).toHaveTextContent("Open pipeline $454,500. Closed $85,000.");
});

test("a moved deal appears in its new stage and keeps focus", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Stage, deal 1"), { target: { value: "closed" } });
  expect(within(screen.getByRole("region", { name: "Closed" })).getByLabelText("Deal 1")).toHaveValue("Stellar Labs");
  expect(screen.getByLabelText("Stage, deal 1")).toHaveFocus();
});

test("a deal in an unknown stage is listed under Other stage and its select shows it", async () => {
  open({ deals: [{ id: "a", name: "Old CRM import", stage: "won", value: "25k" }] });
  await frameReady();
  const other = screen.getByRole("region", { name: "Other stage" });
  expect(within(other).getByLabelText("Deal 1")).toHaveValue("Old CRM import");
  expect(screen.getByLabelText("Stage, deal 1")).toHaveValue("won");
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
  await wait();
  expectNoSaveOnOpen();
});

test("a chance above 100% saves 100", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Chance to close, deal 3"), { target: { value: "700" } });
  await wait();
  expect(lastSavedData().deals[2].winProb).toBe(100);
});

test("a new deal starts in Discovery at 20%", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New deal"), { target: { value: "Harbor Health" } });
  fireEvent.change(screen.getByLabelText("New deal, value"), { target: { value: "30000" } });
  fireEvent.click(screen.getByRole("button", { name: "Add deal" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.deals.at(-1)).toMatchObject({ name: "Harbor Health", stage: "discovery", value: 30000, winProb: 20 });
  expect(saved.deals.slice(0, 5)).toEqual(full.deals);
});

test("removing deal 2 keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove deal 2" }));
  await wait();
  expect(lastSavedData().deals).toEqual(full.deals.filter((_, i) => i !== 1));
});

test("the coach adds a deal with its chance kept in range", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_deal", payload: { name: "Pilot", value: "9000", stage: "qualified", winProb: 140 } }, "Add this deal");
  const saved = lastSavedData();
  expect(saved.deals.at(-1)).toMatchObject({ name: "Pilot", value: 9000, stage: "qualified", winProb: 100 });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach deal in an unknown stage isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_deal", payload: { name: "Pilot", stage: "won" } }, "Add this deal");
  expectNoSaveOnOpen();
});

test("a coach suggestion with numbers it can't read isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_deal", payload: { name: "Pilot", stage: "qualified", value: "$25,000", winProb: "60%" } }, "Add this deal");
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});

test("a chance to close keeps its decimals", async () => {
  renderFrameworkPage(SalesPipeline, { route: "sales-pipeline", type: "sales_pipeline", fixture: { deals: [{ name: "A", stage: "proposal", value: 1000, winProb: 10 }] } });
  await frameReady();
  fireEvent.change(screen.getByLabelText("Chance to close, deal 1"), { target: { value: "12.5" } });
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().deals[0].winProb).toBe(12.5);
});
