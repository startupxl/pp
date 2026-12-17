import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/competitive_benchmarking";
import CompetitiveBenchmarking from "./CompetitiveBenchmarking";

const open = (fixture) => renderFrameworkPage(CompetitiveBenchmarking, { route: "competitive-benchmarking", type: "competitive_benchmarking", fixture });

standardPageTests({
  Page: CompetitiveBenchmarking,
  route: "competitive-benchmarking",
  type: "competitive_benchmarking",
  full,
  edit: {
    name: "changing one score",
    run: async (s) => fireEvent.change(s.getByRole("combobox", { name: "Support, Tasklane" }), { target: { value: "4" } }),
    paths: ["scores.support.us"],
    expect: (saved) => expect(saved.scores.support.us).toBe(4),
  },
});

test("leads with how many areas you lead and the biggest gap", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Areas you lead" })).toHaveTextContent("2 of 6");
  expect(screen.getByRole("region", { name: "Biggest gap" })).toHaveTextContent("Support");
});

test("an empty document shows the default areas and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("rowheader", { name: "Pricing" })).toBeInTheDocument();
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("removing one competitor from an old document without ids keeps the others", async () => {
  open({ ...full, competitors: [{ name: "Alpha" }, { name: "Beta" }] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove Alpha" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const { lastSavedData } = await import("../test/pageKit");
  expect(lastSavedData().competitors).toEqual([{ name: "Beta" }]);
});
