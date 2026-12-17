import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/innovation_sandbox";
import InnovationSandbox from "./InnovationSandbox";

const open = (fixture) => renderFrameworkPage(InnovationSandbox, { route: "innovation-sandbox", type: "innovation_sandbox", fixture });

standardPageTests({
  Page: InnovationSandbox,
  route: "innovation-sandbox",
  type: "innovation_sandbox",
  full,
  edit: {
    name: "changing an idea's evidence score",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Evidence score, WhatsApp appointment reminders" }), { target: { value: "7.5" } }),
    paths: ["hypotheses.1.score"],
    expect: (saved) => expect(saved.hypotheses[1].score).toBe(7.5),
  },
});

test("shows the three columns of the board", async () => {
  open(full);
  await frameReady();
  expect(within(screen.getByRole("region", { name: "Testing" })).getByDisplayValue("WhatsApp appointment reminders")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Promoted" })).toHaveTextContent("Online self-booking page");
  expect(screen.getByRole("region", { name: "Graveyard" })).toHaveTextContent("Hardware check-in kiosk");
  expect(screen.getByRole("region", { name: "Ready to promote" })).toHaveTextContent("1");
});

test("promoting an idea keeps the other lists", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Promote Per-seat pricing for clinics under 20 staff" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const saved = lastSavedData();
  expect(saved.promoted).toHaveLength(2);
  expectOriginalFieldsKept(full, saved, ["hypotheses", "promoted"]);
});

test("there is no AI assist panel", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByPlaceholderText(/Ask the AI coach/)).toBeNull();
  expect(screen.queryByText(/Generate a narrative from this workspace/)).toBeNull();
});
