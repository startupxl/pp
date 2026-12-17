import { screen, fireEvent, act } from "@testing-library/react";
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
  expect(screen.getByRole("region", { name: "Manage closely" })).toHaveTextContent("Chief nursing officer");
  expect(screen.getByRole("region", { name: "Keep satisfied" })).toHaveTextContent("Finance director");
  expect(screen.getByRole("region", { name: "Keep informed" })).toHaveTextContent("Ward managers");
  expect(screen.getByRole("region", { name: "Monitor" })).toHaveTextContent("Agency staff");
});
