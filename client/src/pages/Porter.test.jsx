import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/porter";
import Porter from "./Porter";

standardPageTests({
  Page: Porter,
  route: "porter",
  type: "porter",
  full,
  edit: {
    name: "writing in one quadrant",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Cost leadership" }), { target: { value: "Bulk buying with two other shops." } }),
    paths: ["quadrants.costLeadership"],
    expect: (saved) => expect(saved.quadrants.costLeadership).toBe("Bulk buying with two other shops."),
  },
});

test("leads with the lean and places competitors in their quadrant", async () => {
  renderFrameworkPage(Porter, { route: "porter", type: "porter", fixture: full });
  await frameReady();
  expect(screen.getByRole("region", { name: "Where your thinking leans" })).toHaveTextContent("Differentiation");
  expect(screen.getByRole("region", { name: "Focused differentiation" })).toHaveTextContent("Rapha");
  expect(screen.getByRole("region", { name: "Cost leadership" })).toHaveTextContent("Halfords");
});
