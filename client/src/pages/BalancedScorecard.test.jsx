import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/balanced_scorecard";
import BalancedScorecard from "./BalancedScorecard";

const open = (fixture) => renderFrameworkPage(BalancedScorecard, { route: "balanced-scorecard", type: "balanced_scorecard", fixture });

standardPageTests({
  Page: BalancedScorecard,
  route: "balanced-scorecard",
  type: "balanced_scorecard",
  full,
  edit: {
    name: "updating one KPI's current value",
    run: async (s) => fireEvent.change(s.getByRole("spinbutton", { name: "Current, Margin" }), { target: { value: "19" } }),
    paths: ["perspectives.0.kpis.1.current"],
    expect: (saved) => expect(saved.perspectives[0].kpis[1].current).toBe(19),
  },
});

test("leads with KPIs on target and shows a status per perspective", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "On target" })).toHaveTextContent("2 of 5 KPIs");
  expect(screen.getByRole("region", { name: "Customer" })).toHaveTextContent("At risk");
});

test("a KPI with target 0 asks for a target instead of showing NaN", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Learning & Growth" })).toHaveTextContent("Set a target");
});

test("an empty document shows the sample scorecard and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("spinbutton", { name: "Current, Net Promoter Score" })).toBeInTheDocument();
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("a new scorecard asks for targets instead of calling everything critical", async () => {
  const { TOOL_CONFIG } = await import("../startTool");
  open(TOOL_CONFIG.balanced_scorecard.buildData());
  await frameReady();
  expect(screen.queryByText("Critical")).toBeNull();
  expect(screen.getAllByText("No targets yet")).toHaveLength(4);
  expect(screen.getByRole("region", { name: "On target" })).toHaveTextContent("Set a target on each KPI");
});
