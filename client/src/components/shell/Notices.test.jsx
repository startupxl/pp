import { screen, fireEvent, act, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";

vi.mock("../../api", async () => ({ api: (await import("../../test/pageKit")).mockApi }));
vi.mock("../../hooks/usePlan", async () => ({ usePlan: (await import("../../test/pageKit")).mockUsePlan }));
vi.mock("../../AuthContext", async () => ({ useAuth: (await import("../../test/pageKit")).mockUseAuth }));
import { renderFrameworkPage, frameReady, lastSavedData, mockApi } from "../../test/pageKit";
import BurnRate from "../../pages/BurnRate";
import Notices from "./Notices";

const costs = { fixedCosts: [{ name: "Rent", label: "Rent", amount: 10 }, { name: "Ads", label: "Ads", amount: 5 }] };
const openPage = async (fixture = costs) => {
  const utils = renderFrameworkPage(BurnRate, { route: "burn-rate", type: "burn_rate", fixture });
  await frameReady();
  return utils;
};
const setOnline = (on) => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(on);
  act(() => void window.dispatchEvent(new Event(on ? "online" : "offline")));
};
const removeRent = () => fireEvent.click(screen.getByRole("button", { name: "Remove Rent" }));
const undoButton = () => screen.queryByRole("button", { name: "Undo" });
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("a removed row can be put back, in its old place, with focus on it", async () => {
  await openPage();
  expect(undoButton()).toBeNull();
  removeRent();
  expect(screen.getByText("Removed Rent.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Remove Rent" })).toBeNull();
  fireEvent.click(undoButton());
  expect(screen.getByRole("button", { name: "Remove Rent" })).toHaveFocus();
  expect(undoButton()).toBeNull();
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().fixedCosts.map((c) => c.label)).toEqual(["Rent", "Ads"]);
});

test("the next edit withdraws the offer, so Undo can't throw that edit away", async () => {
  await openPage();
  removeRent();
  fireEvent.click(screen.getByRole("button", { name: "Remove Ads" }));
  expect(screen.getByText("Removed Ads.")).toBeInTheDocument();
  fireEvent.click(undoButton());
  expect(screen.queryByRole("button", { name: "Remove Rent" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Remove Ads" }));
  await act(() => new Promise((r) => setTimeout(r, 5))); // the press is over
  fireEvent.change(screen.getAllByRole("spinbutton")[0], { target: { value: "77" } });
  expect(undoButton()).toBeNull();
});

test("the offer goes away after 20 seconds, but not while it's being used", async () => {
  await openPage();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  removeRent();
  fireEvent.focus(undoButton());
  act(() => void vi.advanceTimersByTime(30000));
  expect(undoButton()).not.toBeNull();
  fireEvent.blur(undoButton());
  act(() => void vi.advanceTimersByTime(20001));
  expect(undoButton()).toBeNull();
});

test("the offer can be dismissed, and doesn't follow you to another page", async () => {
  const { unmount } = await openPage();
  removeRent();
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(undoButton()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Remove Ads" }));
  unmount();
  render(<Notices />);
  expect(undoButton()).toBeNull();
});

test("offline is said before a save fails, and the change goes out by itself afterwards", async () => {
  await openPage();
  setOnline(false);
  expect(screen.getByText(/^You're offline\./)).toBeInTheDocument();
  mockApi.updateDocument.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  removeRent();
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(screen.getByText("Not saved")).toBeInTheDocument();
  setOnline(true);
  await screen.findByText("Saved");
  expect(mockApi.updateDocument).toHaveBeenCalledTimes(2);
  expect(lastSavedData().fixedCosts.map((c) => c.label)).toEqual(["Ads"]);
  expect(screen.queryByText(/^You're offline\./)).toBeNull();
  expect(screen.getByText("You're back online.")).toBeInTheDocument();
});

test("the browser asks before closing a page with a change that isn't saved", async () => {
  await openPage();
  const leave = () => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(leave()).toBe(false);
  mockApi.updateDocument.mockRejectedValue(new TypeError("Failed to fetch"));
  removeRent();
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(leave()).toBe(true);
});
