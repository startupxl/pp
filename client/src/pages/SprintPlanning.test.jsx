import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData } from "../test/pageKit";
import { full } from "../fixtures/sprint_planning";
import SprintPlanning from "./SprintPlanning";

const open = (fixture) => renderFrameworkPage(SprintPlanning, { route: "sprint-planning", type: "sprint_planning", fixture });
const settle = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: SprintPlanning,
  route: "sprint-planning",
  type: "sprint_planning",
  full,
  edit: {
    name: "moving a task into the sprint",
    run: async (s) => fireEvent.click(s.getByRole("button", { name: "Move Reschedule link in the reminder text to the sprint" })),
    paths: ["backlog", "sprint"],
    expect: (saved) => {
      expect(saved.backlog).toEqual([full.backlog[0]]);
      expect(saved.sprint).toEqual([...full.sprint, full.backlog[1]]);
    },
  },
});

test("leads with committed points against capacity", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Committed" });
  expect(answer).toHaveTextContent("29 of 60 points");
  expect(answer).toHaveTextContent("Underused");
});

test("a capacity stored as a string is saved back as a string", async () => {
  open({ ...full, capacity: "60" });
  await frameReady();
  const cap = screen.getByRole("spinbutton", { name: "Capacity in points" });
  fireEvent.change(cap, { target: { value: "45" } });
  fireEvent.blur(cap);
  await settle();
  expect(lastSavedData().capacity).toBe("45");
});

test("remove buttons are always visible, not only on hover", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("button", { name: "Remove Fix time zones on reminder texts" }).className).not.toMatch(/opacity-0/);
});

test("moving a task keeps keyboard focus on its move button", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Move Waitlist for cancelled slots to the sprint" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Move Waitlist for cancelled slots to the backlog" }));
});
