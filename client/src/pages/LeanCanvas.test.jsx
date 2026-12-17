import { screen, within, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi, afterEach } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { renderFrameworkPage, expectNoSaveOnOpen, expectOriginalFieldsKept, lastSavedData, mockApi } from "../test/pageKit";
import { full, sparse } from "../fixtures/lean_canvas";
import LeanCanvas, { boxStatus } from "./LeanCanvas";

const open = (fixture, opts = {}) => renderFrameworkPage(LeanCanvas, { route: "lean-canvas", type: "lean_canvas", fixture, ...opts });
const box = (name) => screen.getByRole("region", { name });
// "<b>6 of 9</b> boxes filled" reads as one sentence.
const meter = (n) => screen.findByText((_, el) => el?.tagName === "SPAN" && el.textContent === `${n} of 9 boxes filled`);
afterEach(() => vi.useRealTimers());

test("boxStatus: empty, draft under 40 characters, strong otherwise", () => {
  expect(boxStatus("")).toBe("empty");
  expect(boxStatus("   ")).toBe("empty");
  expect(boxStatus(undefined)).toBe("empty");
  expect(boxStatus("Hospital staff groups")).toBe("draft");
  expect(boxStatus("x".repeat(40))).toBe("strong");
});

test("renders the nine boxes with fill-order numbers", async () => {
  open(full);
  await screen.findByRole("region", { name: "Customer segments" });
  for (const name of ["Problem", "Solution", "Key metrics", "Unique value", "Unfair advantage", "Channels", "Customer segments", "Cost structure", "Revenue streams"]) {
    expect(box(name)).toBeInTheDocument();
  }
  expect(within(box("Customer segments")).getByText("1")).toBeInTheDocument();
  expect(within(box("Unfair advantage")).getByText("9")).toBeInTheDocument();
});

test("an old empty canvas renders", async () => {
  open(sparse);
  expect(await meter(0)).toBeInTheDocument();
});

test("the meter counts filled boxes and the dots show each box's status", async () => {
  open(full);
  expect(await meter(6)).toBeInTheDocument();
  expect(within(box("Problem")).getByText("Strong")).toBeInTheDocument();
  expect(within(box("Channels")).getByText("Draft")).toBeInTheDocument();
  expect(within(box("Key metrics")).getByText("Empty")).toBeInTheDocument();
});

test("opening saves nothing", async () => {
  open(full);
  await meter(6);
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("editing a box saves it and keeps every other field", async () => {
  open(full);
  await meter(6);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.change(screen.getByRole("textbox", { name: "Key metrics" }), { target: { value: "Weekly active nurses; meals per nurse a week" } });
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.keyMetrics).toBe("Weekly active nurses; meals per nurse a week");
  expectOriginalFieldsKept(full, saved, ["keyMetrics"]);
});

test("the riskiest assumption is saved as a new field", async () => {
  open(full);
  await meter(6);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.change(screen.getByRole("textbox", { name: "Riskiest assumption" }), { target: { value: "Nurses will pay $11 a meal" } });
  await act(() => vi.advanceTimersByTimeAsync(600));
  const saved = lastSavedData();
  expect(saved.riskiestAssumption).toBe("Nurses will pay $11 a meal");
  expectOriginalFieldsKept(full, saved);
});

test("steps follow which boxes are filled", async () => {
  open(full);
  await meter(6);
  const bar = screen.getByRole("navigation", { name: "Steps" });
  expect(within(bar).getByRole("button", { name: /Customer and problem/ })).toHaveTextContent("done");
  expect(within(bar).getByRole("button", { name: /The money/ })).toHaveAttribute("aria-current", "step");
});

test("the coach's set_box suggestion fills a known box and ignores unknown ones", async () => {
  open(full, { planName: "pro" });
  mockApi.aiCoach.mockResolvedValue({
    reply: "Two ideas.",
    suggestions: [
      { id: "s1", title: "Key metrics", body: "Track meals per nurse.", action: { type: "set_box", payload: { key: "keyMetrics", text: "Meals per nurse a week" } } },
      { id: "s2", title: "Bad", body: "Unknown box.", action: { type: "set_box", payload: { key: "notABox", text: "x" } } },
    ],
  });
  await meter(6);
  await userEvent.click(screen.getByRole("tab", { name: "Coach" }));
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  const [first, second] = await screen.findAllByRole("button", { name: "Use this" });
  await userEvent.click(second);
  expect(screen.getByRole("textbox", { name: "Key metrics" })).toHaveValue("");
  await userEvent.click(first);
  expect(screen.getByRole("textbox", { name: "Key metrics" })).toHaveValue("Meals per nurse a week");
  expect(screen.queryByRole("textbox", { name: "notABox" })).not.toBeInTheDocument();
});
