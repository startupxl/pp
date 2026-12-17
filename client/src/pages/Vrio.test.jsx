import { screen, within, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/vrio";
import Vrio from "./Vrio";

standardPageTests({
  Page: Vrio,
  route: "vrio",
  type: "vrio",
  full,
  edit: {
    name: "marking one resource rare",
    run: async (s) => fireEvent.click(s.getByRole("button", { name: /Rare, Wholesale price list/ })),
    paths: ["resources.3.rare"],
    expect: (saved) => expect(saved.resources[3].rare).toBe(true),
  },
});

test("leads with the number of sustained advantages and shows a verdict per resource", async () => {
  renderFrameworkPage(Vrio, { route: "vrio", type: "vrio", fixture: full });
  await frameReady();
  expect(screen.getByRole("region", { name: "Sustained advantages" })).toHaveTextContent("1 of 4");
  const row = screen.getByRole("row", { name: /Cafe in the train station/ });
  expect(within(row).getByText("Temporary advantage")).toBeInTheDocument();
});
