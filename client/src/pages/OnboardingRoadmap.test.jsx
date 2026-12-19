import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen, mockApi } from "../test/pageKit";
import { full } from "../fixtures/onboarding_roadmap";
import OnboardingRoadmap from "./OnboardingRoadmap";

const open = (fixture, planName) => renderFrameworkPage(OnboardingRoadmap, { route: "onboarding-roadmap", type: "onboarding_roadmap", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: OnboardingRoadmap,
  route: "onboarding-roadmap",
  type: "onboarding_roadmap",
  full,
  edit: {
    name: "ticking Meet your onboarding buddy",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Meet your onboarding buddy" })),
    paths: ["phases.1.tasks.1.done"],
    expect: (saved) => expect(saved.phases[1].tasks[1].done).toBe(true),
  },
});

test("leads with progress and the current phase", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Onboarding progress" });
  expect(answer).toHaveTextContent("43%");
  expect(answer).toHaveTextContent("Now: Week 1: Settling in (1 of 3 done).");
});

test("when everything is ticked it says so", async () => {
  open({ ...full, phases: [{ id: "p", label: "Only", tasks: [{ id: "t", label: "One", done: true }] }] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Onboarding progress" })).toHaveTextContent("All done.");
});

test("adding a task to Month 1 keeps the other phases unchanged", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New tasks, month 1: first project"), { target: { value: "Present at design crit" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Tasks, Month 1: First project" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.phases[2].tasks.at(-1)).toMatchObject({ label: "Present at design crit", done: false });
  expect(saved.phases.slice(0, 2)).toEqual(full.phases.slice(0, 2));
  expectOriginalFieldsKept(full, saved, ["phases.2.tasks"]);
});

test("a phase without tasks doesn't break the page", async () => {
  open({ phases: [{ id: "p", label: "Later" }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});

test("the new hire's name saves as typed", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New hire"), { target: { value: "Leah O." } });
  await wait();
  expect(lastSavedData().employeeName).toBe("Leah O.");
});

test("people to know can be edited", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Role, Sarah Jenkins"), { target: { value: "Buddy, design team" } });
  await wait();
  expect(lastSavedData().contacts[1]).toEqual({ id: "c2", name: "Sarah Jenkins", role: "Buddy, design team" });
});

test("the coach adds a task to the phase it names", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_task", payload: { phase: "before day one", label: "Send welcome pack" } }, "Add to this phase");
  expect(lastSavedData().phases[0].tasks.at(-1)).toMatchObject({ label: "Send welcome pack", done: false });
});

test("the coach ignores a phase that isn't there", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_task", payload: { phase: "Month 6", label: "x" } }, "Add to this phase");
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
});
