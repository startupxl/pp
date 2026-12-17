import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/decision_sir";
import SirWorkshop from "./SirWorkshop";

const open = (fixture) => renderFrameworkPage(SirWorkshop, { route: "decision-sir", type: "decision_sir", fixture });

standardPageTests({
  Page: SirWorkshop,
  route: "decision-sir",
  type: "decision_sir",
  full,
  edit: {
    name: "typing a money figure keeps it as text",
    run: async (s) => fireEvent.change(s.getByRole("spinbutton", { name: "Money at risk per hour" }), { target: { value: "120" } }),
    paths: ["financialRiskPerHour"],
    expect: (saved) => expect(saved.financialRiskPerHour).toBe("120"),
  },
});

test("leads with the recommendation and time to value", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Your recommendation" });
  expect(answer).toHaveTextContent("Move to a hosted order platform");
  expect(answer).toHaveTextContent("4 months to value");
});

test("editing the recommendation keeps every other field", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("textbox", { name: "What you recommend" }), { target: { value: "Delay to April." } });
  await new Promise((r) => setTimeout(r, 650));
  const { lastSavedData, expectOriginalFieldsKept } = await import("../test/pageKit");
  expectOriginalFieldsKept(full, lastSavedData(), ["recommendation"]);
});

test("shows no return figure, since the page has no real cost to divide by", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByRole("region", { name: "Return" })).toBeNull();
  expect(screen.queryByText(/a year, from risk avoided/)).toBeNull();
});
