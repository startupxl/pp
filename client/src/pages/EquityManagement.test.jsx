import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/equity_management";
import EquityManagement from "./EquityManagement";

const open = (fixture, planName) => renderFrameworkPage(EquityManagement, { route: "equity-management", type: "equity_management", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: EquityManagement,
  route: "equity-management",
  type: "equity_management",
  full,
  edit: {
    name: "editing Aether Capital's shares",
    run: async (s) => fireEvent.change(s.getByLabelText("Shares, Aether Capital"), { target: { value: "6000000" } }),
    paths: ["shareholders.2.shares"],
    expect: (saved) => expect(saved.shareholders[2].shares).toBe(6000000),
  },
});

test("leads with what the founders own", async () => {
  open({});
  await frameReady();
  const answer = screen.getByRole("region", { name: "Founders own" });
  expect(answer).toHaveTextContent("52.3%");
  expect(answer).toHaveTextContent("Investors 33.7%. Option pool 14.0%. 17,200,000 shares.");
});

test("the new round shows the new investor's stake and the average dilution", async () => {
  open(full);
  await frameReady();
  const round = screen.getByRole("region", { name: "Model a new round" });
  expect(round).toHaveTextContent("Lumen Ventures would own 10.0%");
  expect(round).toHaveTextContent(/Existing holders lose \d+\.\d points on average/);
});

test("a stored share class outside the list is shown as stored", async () => {
  open({ ...full, shareholders: [{ id: "x", name: "Seed fund", type: "SAFE", shares: 10 }] });
  await frameReady();
  expect(screen.getByLabelText("Share class, Seed fund")).toHaveValue("SAFE");
  await wait();
  expectNoSaveOnOpen();
});

test("a holder with no name and text shares doesn't break the page", async () => {
  open({ shareholders: [{ shares: "4,500,000" }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined/);
});

test("removing shareholder 2 of two with the same name keeps the first", async () => {
  open({ ...full, shareholders: [{ id: "a", name: "Jo", type: "Common", shares: 1 }, { id: "b", name: "Jo", type: "Common", shares: 2 }] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove shareholder 2" }));
  await wait();
  expect(lastSavedData().shareholders.map((h) => h.id)).toEqual(["a"]);
});

test("adding a shareholder saves the class and a number of shares", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New shareholder"), { target: { value: "Dana Lee" } });
  fireEvent.change(screen.getByLabelText("New shareholder, shares"), { target: { value: "50000" } });
  fireEvent.click(screen.getByRole("button", { name: "Add shareholder" }));
  await wait();
  expect(lastSavedData().shareholders.at(-1)).toMatchObject({ name: "Dana Lee", type: "Common", shares: 50000 });
  expectOriginalFieldsKept(full, lastSavedData(), ["shareholders"]);
});

test("the coach adds a shareholder", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_shareholder", payload: { name: "Rho Fund", type: "Preferred (B)", shares: "300000" } }, "Add to the cap table");
  expect(lastSavedData().shareholders.at(-1)).toMatchObject({ name: "Rho Fund", type: "Preferred (B)", shares: 300000 });
});
