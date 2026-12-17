import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/core_competency";
import CoreCompetency from "./CoreCompetency";

standardPageTests({
  Page: CoreCompetency,
  route: "core-competency",
  type: "core_competency",
  full,
  edit: {
    name: "editing the notes",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Notes" }), { target: { value: "Check with sales." } }),
    paths: ["notes"],
    expect: (saved) => expect(saved.notes).toBe("Check with sales."),
  },
});

test("leads with the core competencies and groups the rest by tier", async () => {
  renderFrameworkPage(CoreCompetency, { route: "core-competency", type: "core_competency", fixture: full });
  await frameReady();
  expect(screen.getByRole("region", { name: "Core competencies" })).toHaveTextContent("1 of 3");
  expect(screen.getByRole("region", { name: "Strong asset" })).toHaveTextContent("Onboarding team");
  expect(screen.getByRole("region", { name: "Developing" })).toHaveTextContent("Partnerships");
});

test("ticking a criterion saves only that competency's flag", async () => {
  renderFrameworkPage(CoreCompetency, { route: "core-competency", type: "core_competency", fixture: full });
  await frameReady();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.click(screen.getByRole("button", { name: /Opens new markets, Onboarding team/ }));
  const { act } = await import("@testing-library/react");
  await act(() => vi.advanceTimersByTimeAsync(600));
  const { lastSavedData, expectOriginalFieldsKept } = await import("../test/pageKit");
  const saved = lastSavedData();
  expect(saved.competencies[1].extendable).toBe(true);
  expectOriginalFieldsKept(full, saved, ["competencies.1.extendable"]);
  vi.useRealTimers();
});
