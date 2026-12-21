import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/product_analytics";
import ProductAnalytics from "./ProductAnalytics";

const open = (fixture, planName) => renderFrameworkPage(ProductAnalytics, { route: "product-analytics", type: "product_analytics", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

standardPageTests({
  Page: ProductAnalytics,
  route: "product-analytics",
  type: "product_analytics",
  full,
  edit: {
    name: "editing Tuesday's daily active",
    run: async (s) => fireEvent.change(s.getByLabelText("Daily active, Tue"), { target: { value: "60" } }),
    paths: ["dailyActive.1.pct"],
    expect: (saved) => expect(saved.dailyActive[1].pct).toBe(60),
  },
});

test("leads with the north star and how close it is", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "North star" });
  expect(answer).toHaveTextContent("2,842 of 4,000");
  expect(answer).toHaveTextContent("71% of the way there. Invoices sent by customers.");
  expect(screen.getByRole("region", { name: "Average daily active" })).toHaveTextContent("44%");
  expect(screen.getByRole("region", { name: "Week 1 retention" })).toHaveTextContent("42%");
  expect(screen.getByText("Most used: Invoice templates (82%). Least used: Custom branding (29%).")).toBeInTheDocument();
});

test("the north star can be changed", async () => {
  open(full);
  await frameReady();
  type("North star metric", "Active shops");
  type("Current", "900");
  type("Target", "1000");
  await wait();
  const saved = lastSavedData();
  expect(saved.northStar).toEqual({ label: "Active shops", current: 900, target: 1000 });
  expectOriginalFieldsKept(full, saved, ["northStar"]);
});

test("editing week 3 of a short cohort pads with blanks and saves only that cohort", async () => {
  const doc = { ...full, cohorts: [{ id: "a", label: "Nov 01", size: 50, retention: [100, 40] }, full.cohorts[0]] };
  open(doc);
  await frameReady();
  type("Cohort 1, week 3", "30");
  await wait();
  const saved = lastSavedData();
  expect(saved.cohorts[0]).toEqual({ id: "a", label: "Nov 01", size: 50, retention: [100, 40, "", 30] });
  expect(saved.cohorts[1]).toEqual(full.cohorts[0]);
  expectOriginalFieldsKept(doc, saved, ["cohorts.0.retention"]);
  expect(screen.getByRole("region", { name: "Week 1 retention" })).toHaveTextContent("41%");
});

test("adding a week shows an empty column without saving, and clearing the last cell keeps the column", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByLabelText("Cohort 1, week 6")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Add week" }));
  expect(screen.getByLabelText("Cohort 1, week 6")).toHaveValue(null);
  await wait();
  expectNoSaveOnOpen();
  type("Cohort 1, week 6", "20");
  type("Cohort 1, week 6", "");
  await wait();
  expect(screen.getByLabelText("Cohort 1, week 6")).toBeInTheDocument();
  expect(lastSavedData().cohorts).toEqual(full.cohorts);
});

test("adding and removing cohorts keeps the others", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add cohort" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove cohort 1" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.cohorts.slice(0, 2)).toEqual(full.cohorts.slice(1));
  expect(saved.cohorts.at(-1)).toMatchObject({ label: "", size: 0, retention: [100] });
});

test("percentages stay between 0 and 100 and keep decimals", async () => {
  open(full);
  await frameReady();
  type("Daily active, Mon", "420");
  type("Cohort 1, week 1", "42.5");
  type("Adoption, feature 1", "150");
  await wait();
  const saved = lastSavedData();
  expect(saved.dailyActive[0].pct).toBe(100);
  expect(saved.cohorts[0].retention[1]).toBe(42.5);
  expect(saved.features[0].adoption).toBe(100);
});

test("odd values render: no lists, a cohort without retention, no target", async () => {
  open({ northStar: { label: "Users", current: 12 }, dailyActive: null, cohorts: [{ label: "A" }], features: null });
  await frameReady();
  expect(screen.getByRole("region", { name: "North star" })).toHaveTextContent("Set a target to see how close you are.");
  expect(screen.getByLabelText("Cohort 1, week 0")).toHaveValue(null);
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
  await wait();
  expectNoSaveOnOpen();
});

test("no old inline colours are left", async () => {
  open(full);
  await frameReady();
  expect(document.querySelector("table")).toBeInTheDocument();
  expect([...document.querySelectorAll("table [style]")].filter((e) => /rgb/.test(e.getAttribute("style")))).toEqual([]);
});

test("the coach adds a feature", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_feature", payload: { name: "Mobile app", adoption: "130" } }, "Track this feature");
  const saved = lastSavedData();
  expect(saved.features.at(-1)).toMatchObject({ name: "Mobile app", adoption: 100 });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach suggestion with numbers it can't read isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_feature", payload: { name: "Mobile app", adoption: "most users" } }, "Track this feature");
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});

test("with nothing entered it shows a dash, not 0%", async () => {
  renderFrameworkPage(ProductAnalytics, { route: "product-analytics", type: "product_analytics", fixture: { dailyActive: [], cohorts: [], features: [] } });
  await frameReady();
  expect(screen.getByRole("region", { name: "Average daily active" })).toHaveTextContent("—");
  expect(screen.getByRole("region", { name: "Week 1 retention" })).toHaveTextContent("—");
});

test("an empty week can be added, and a cleared day goes back to not entered", async () => {
  renderFrameworkPage(ProductAnalytics, { route: "product-analytics", type: "product_analytics", fixture: { dailyActive: [], cohorts: [], features: [] } });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add a week" }));
  fireEvent.change(screen.getByLabelText("Daily active, Mon"), { target: { value: "30" } });
  fireEvent.change(screen.getByLabelText("Daily active, Tue"), { target: { value: "50" } });
  expect(screen.getByRole("region", { name: "Average daily active" })).toHaveTextContent("40%");
  fireEvent.change(screen.getByLabelText("Daily active, Tue"), { target: { value: "" } });
  expect(screen.getByRole("region", { name: "Average daily active" })).toHaveTextContent("30%");
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().dailyActive.map((d) => d.day)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  expect(lastSavedData().dailyActive.map((d) => d.pct)).toEqual([30, "", "", "", "", "", ""]);
});
