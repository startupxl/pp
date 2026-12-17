import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/three_horizons";
import ThreeHorizons from "./ThreeHorizons";

standardPageTests({
  Page: ThreeHorizons,
  route: "three-horizons",
  type: "three_horizons",
  full,
  edit: {
    name: "moving an initiative to another horizon",
    run: async (s) => fireEvent.change(s.getByRole("combobox", { name: "Horizon, Branch staffing model" }), { target: { value: "h3" } }),
    paths: ["initiatives.1.x"],
    expect: (saved) => expect(saved.initiatives[1].x).toBeGreaterThanOrEqual(66.67),
  },
});

test("leads with the mix against 70/20/10 and lists initiatives by horizon", async () => {
  renderFrameworkPage(ThreeHorizons, { route: "three-horizons", type: "three_horizons", fixture: full });
  await frameReady();
  expect(screen.getByRole("region", { name: "Your mix" })).toHaveTextContent("40% · 40% · 20%");
  expect(screen.getByRole("region", { name: "Horizon 3: Future options" })).toHaveTextContent("Embedded finance for marketplaces");
});

test("an empty map shows what to add", async () => {
  renderFrameworkPage(ThreeHorizons, { route: "three-horizons", type: "three_horizons", fixture: {} });
  await frameReady();
  expect(screen.getByText(/Add initiatives to see your mix/)).toBeInTheDocument();
});
