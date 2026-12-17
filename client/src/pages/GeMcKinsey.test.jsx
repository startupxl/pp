import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/ge_mckinsey";
import GeMcKinsey from "./GeMcKinsey";

standardPageTests({
  Page: GeMcKinsey,
  route: "ge-mckinsey",
  type: "ge_mckinsey",
  full,
  edit: {
    name: "moving a unit stronger with the arrow keys",
    run: async (s) => fireEvent.keyDown(s.getByRole("button", { name: /^Toasters:/ }), { key: "ArrowRight" }),
    paths: ["bubbles.2.x", "bubbles.2.y"],
    expect: (saved) => expect(saved.bubbles[2]).toMatchObject({ x: 75, y: 85 }),
  },
});

test("leads with revenue share per call and gives each unit a recommendation", async () => {
  renderFrameworkPage(GeMcKinsey, { route: "ge-mckinsey", type: "ge_mckinsey", fixture: full });
  await frameReady();
  expect(screen.getByRole("region", { name: "Revenue in invest / grow" })).toHaveTextContent("54%");
  const row = screen.getByRole("row", { name: /Toasters/ });
  expect(within(row).getByText("Harvest / divest")).toBeInTheDocument();
});
