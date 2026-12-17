import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/unit_economics";
import UnitEconomics from "./UnitEconomics";

const open = (fixture) => renderFrameworkPage(UnitEconomics, { route: "unit-economics", type: "unit_economics", fixture });

standardPageTests({
  Page: UnitEconomics,
  route: "unit-economics",
  type: "unit_economics",
  full,
  edit: {
    name: "changing churn",
    run: async (s) => fireEvent.change(s.getByRole("spinbutton", { name: "Monthly churn" }), { target: { value: "4" } }),
    paths: ["churnPct"],
    expect: (saved) => expect(saved.churnPct).toBe(4),
  },
});

test("leads with LTV to CAC", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "LTV to CAC" })).toHaveTextContent("10.0 to 1");
  expect(screen.getByRole("region", { name: "Lifetime value" })).toHaveTextContent("$2,000");
  expect(screen.getByRole("region", { name: "Cost to acquire" })).toHaveTextContent("$200");
});

test("no new customers shows a hint, not Infinity", async () => {
  open({ aov: 100, churnPct: 5, monthlySpend: 10000, newCustomers: 0 });
  await frameReady();
  expect(screen.getByText("Add new customers a month for a real CAC")).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Infinity|NaN/);
});
