import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/stakeholder_mapping";
import StakeholderMapping from "./StakeholderMapping";

const open = (fixture) => renderFrameworkPage(StakeholderMapping, { route: "stakeholder-mapping", type: "stakeholder_mapping", fixture });

standardPageTests({
  Page: StakeholderMapping,
  route: "stakeholder-mapping",
  type: "stakeholder_mapping",
  full,
  edit: {
    name: "moving a stakeholder with the arrow keys",
    run: async (s) => fireEvent.keyDown(s.getByRole("button", { name: /^Finance director:/ }), { key: "ArrowRight" }),
    paths: ["stakeholders.1.interest", "stakeholders.1.power"],
    expect: (saved) => expect(saved.stakeholders[1]).toMatchObject({ interest: 35, power: 80 }),
  },
});

test("an empty document shows the samples and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getAllByText("Lead Investor").length).toBeGreaterThan(0);
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("groups stakeholders by what to do with them", async () => {
  open(full);
  await frameReady();
  expect(within(screen.getByRole("region", { name: "Manage closely" })).getByDisplayValue("Chief nursing officer")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Keep satisfied" })).getByDisplayValue("Finance director")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Keep informed" })).getByDisplayValue("Ward managers")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Monitor" })).getByDisplayValue("Agency staff")).toBeInTheDocument();
});

test("typing a power number keeps the field in place until you leave it", async () => {
  open(full);
  await frameReady();
  const input = screen.getByRole("spinbutton", { name: "Power, Finance director" });
  input.focus();
  fireEvent.change(input, { target: { value: "3" } });
  expect(input.isConnected).toBe(true);
  expect(input).toHaveValue(3);
  fireEvent.blur(input);
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const { lastSavedData } = await import("../test/pageKit");
  expect(lastSavedData().stakeholders[1]).toMatchObject({ name: "Finance director", power: 3, interest: 30 });
  expect(within(screen.getByRole("region", { name: "Monitor" })).getByDisplayValue("Finance director")).toBeInTheDocument();
});

test("a stakeholder's name and role can be edited", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("textbox", { name: "Name, stakeholder 3" }), { target: { value: "Ward leads" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Role, stakeholder 3" }), { target: { value: "Daily users and rota owners" } });
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const { lastSavedData, expectOriginalFieldsKept } = await import("../test/pageKit");
  const saved = lastSavedData();
  expect(saved.stakeholders[2]).toMatchObject({ name: "Ward leads", role: "Daily users and rota owners", power: 40, interest: 90 });
  expectOriginalFieldsKept(full, saved, ["stakeholders.2.name", "stakeholders.2.role"]);
});
