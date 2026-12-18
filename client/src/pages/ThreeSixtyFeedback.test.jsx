import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/three_sixty_feedback";
import ThreeSixtyFeedback from "./ThreeSixtyFeedback";

const open = (fixture) => renderFrameworkPage(ThreeSixtyFeedback, { route: "360-feedback", type: "three_sixty_feedback", fixture });

standardPageTests({
  Page: ThreeSixtyFeedback,
  route: "360-feedback",
  type: "three_sixty_feedback",
  full,
  edit: {
    name: "setting one competency score",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Score, Operational Excellence" }), { target: { value: "2" } }),
    paths: ["competencies.1.score"],
    expect: (saved) => expect(saved.competencies[1].score).toBe(2),
  },
});

test("leads with the average score and the summary, not an AI label", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Average score" });
  expect(answer).toHaveTextContent("3.5 / 5");
  expect(answer).toHaveTextContent("2 blind spots were flagged");
  expect(screen.queryByText(/AI Insights/i)).toBeNull();
});

test("removes the second of two identical blind spots", async () => {
  open(full);
  await frameReady();
  const blind = screen.getByRole("list", { name: "Blind spot notes" });
  fireEvent.click(within(blind).getAllByRole("button", { name: "Remove Interrupts in rota meetings" })[1]);
  await new Promise((r) => setTimeout(r, 650));
  expect(lastSavedData().johari).toEqual({ ...full.johari, blind: ["Interrupts in rota meetings"] });
});

test("an empty document shows the starting competencies and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("slider", { name: "Score, Team Development" })).toBeInTheDocument();
  await expectNoSaveOnOpen();
});
