import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/market_sizing";
import MarketSizing from "./MarketSizing";

const open = (fixture) => renderFrameworkPage(MarketSizing, { route: "market-sizing", type: "market_sizing", fixture });

standardPageTests({
  Page: MarketSizing,
  route: "market-sizing",
  type: "market_sizing",
  full,
  edit: {
    name: "editing the notes",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Sources and working" }), { target: { value: "Updated." } }),
    paths: ["notes"],
    expect: (saved) => expect(saved.notes).toBe("Updated."),
  },
});

test("leads with the obtainable market", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "You can realistically reach" })).toHaveTextContent("$3.0M a year");
});

test("warns when the serviceable market is bigger than the total", async () => {
  open({ tam: 100, sam: 200, som: 10, notes: "" });
  await frameReady();
  expect(screen.getByRole("alert")).toHaveTextContent("Serviceable market can't be bigger than the total market.");
});

test("zeros show what to enter, and opening saves nothing", async () => {
  open({ tam: 0, sam: 0, som: 0, notes: "" });
  await frameReady();
  expect(screen.getByText(/Enter all three markets/)).toBeInTheDocument();
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});
