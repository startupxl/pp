import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/porter_five_forces";
import PorterFiveForces from "./PorterFiveForces";

const open = (fixture) => renderFrameworkPage(PorterFiveForces, { route: "porter-five-forces", type: "porter_five_forces", fixture });

standardPageTests({
  Page: PorterFiveForces,
  route: "porter-five-forces",
  type: "porter_five_forces",
  full,
  edit: {
    name: "changing one force's pressure",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Pressure, Buyer power" }), { target: { value: "40" } }),
    paths: ["forces.2.intensity"],
    expect: (saved) => expect(saved.forces[2].intensity).toBe(40),
  },
});

test("leads with the verdict and names the strongest force", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Industry attractiveness" });
  expect(answer).toHaveTextContent("Moderate");
  expect(answer).toHaveTextContent("competitive rivalry");
});

test("has no page AI panel and an empty document saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.queryByPlaceholderText("Ask the AI coach…")).toBeNull();
  expect(screen.queryByText(/Generate a narrative from this workspace/)).toBeNull();
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});
