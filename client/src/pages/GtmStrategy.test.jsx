import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/gtm_strategy";
import GtmStrategy from "./GtmStrategy";

const open = (fixture) => renderFrameworkPage(GtmStrategy, { route: "gtm-strategy", type: "gtm_strategy", fixture });

standardPageTests({
  Page: GtmStrategy,
  route: "gtm-strategy",
  type: "gtm_strategy",
  full,
  edit: {
    name: "changing one funnel count",
    run: async (s) => fireEvent.change(s.getByRole("spinbutton", { name: "Count, SQLs" }), { target: { value: "200" } }),
    paths: ["funnelStages.2.count"],
    expect: (saved) => expect(saved.funnelStages[2].count).toBe(200),
  },
});

test("leads with the biggest drop in the funnel", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Biggest drop" })).toHaveTextContent("MQLs to SQLs");
  expect(screen.getByRole("region", { name: "Biggest drop" })).toHaveTextContent("18%");
});

test("zero counts show a dash, not NaN, and opening saves nothing", async () => {
  open({ funnelStages: [{ id: "leads", label: "Leads", count: 0 }, { id: "mql", label: "MQLs", count: 0 }], checklist: [], icps: [] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Biggest drop" })).toHaveTextContent("Add funnel counts");
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});
