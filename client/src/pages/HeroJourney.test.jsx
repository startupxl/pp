import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/hero_journey";
import HeroJourney from "./HeroJourney";

const open = (fixture, planName) => renderFrameworkPage(HeroJourney, { route: "hero-journey", type: "hero_journey", fixture, planName });

standardPageTests({
  Page: HeroJourney,
  route: "hero-journey",
  type: "hero_journey",
  full,
  edit: {
    name: "editing stage 5",
    run: async (s) => fireEvent.change(s.getByLabelText("Crossing the Threshold"), { target: { value: "We launched." } }),
    paths: ["stages.4.text"],
    expect: (saved) => expect(saved.stages[4].text).toBe("We launched."),
  },
});

test("leads with the arc and the next stage", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Story arc" });
  expect(answer).toHaveTextContent("7 of 9 stages");
  expect(answer).toHaveTextContent("Next: Reward");
  expect(screen.getByRole("heading", { name: "Act 3: The return" })).toBeInTheDocument();
});

test("groups eight stored stages into acts without crashing", async () => {
  open({ stages: full.stages.slice(0, 8) });
  await frameReady();
  expect(screen.getByRole("region", { name: "Story arc" })).toHaveTextContent("7 of 8 stages");
});

test("the coach adds to the stage it names, and not to unknown ones", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_stage", payload: { stage: "the ordeal", text: "We refunded every patient." } }, "Add to this stage");
  expect(lastSavedData().stages[6].text).toBe(`${full.stages[6].text}\n\nWe refunded every patient.`);
});

test("a stage the page doesn't have isn't applied", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_stage", payload: { stage: "Epilogue", text: "x" } }, "Add to this stage");
  expect(screen.getByText(/couldn't be added automatically/i)).toBeInTheDocument();
});
