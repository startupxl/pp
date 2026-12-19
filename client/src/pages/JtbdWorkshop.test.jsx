import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/jtbd_workshop";
import JtbdWorkshop from "./JtbdWorkshop";

const open = (fixture, planName) => renderFrameworkPage(JtbdWorkshop, { route: "jtbd-workshop", type: "jtbd_workshop", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: JtbdWorkshop,
  route: "jtbd-workshop",
  type: "jtbd_workshop",
  full,
  edit: {
    name: "editing story 1 so-that",
    run: async (s) => fireEvent.change(s.getByLabelText("So that, story 1"), { target: { value: "no slot goes empty" } }),
    paths: ["jobStories.0.so"],
    expect: (saved) => expect(saved.jobStories[0].so).toBe("no slot goes empty"),
  },
});

test("leads with the top opportunity", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Top opportunity" });
  expect(answer).toHaveTextContent("Waitlist auto-fill");
  expect(answer).toHaveTextContent("Score 15 of 20. 1 underserved");
  expect(screen.getAllByText("Underserved")).toHaveLength(1);
});

test("an empty document asks for a scored opportunity", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Top opportunity" })).toHaveTextContent("Score an opportunity to see where to focus.");
});

test("the story reads as one sentence", async () => {
  open(full);
  await frameReady();
  expect(screen.getByText("When a patient cancels last minute, I want to fill the slot from the waitlist, so that my day stays fully booked.")).toBeInTheDocument();
});

test("removing the second of two identical functional jobs keeps the first", async () => {
  open({ ...full, functionalJobs: ["Fill slots", "Fill slots", "Remind"] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove Functional 2" }));
  await wait();
  expect(lastSavedData().functionalJobs).toEqual(["Fill slots", "Remind"]);
});

test("importance saves as a number", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Importance, Leave calendar"), { target: { value: "9" } });
  await wait();
  expect(lastSavedData().opportunities[1]).toEqual({ id: "o2", name: "Leave calendar", importance: 9, satisfaction: 6 });
  expectOriginalFieldsKept(full, lastSavedData(), ["opportunities.1.importance"]);
});

test("adding a job story saves all three parts", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New story, when"), { target: { value: "a new clinician joins" } });
  fireEvent.change(screen.getByLabelText("New story, I want to"), { target: { value: "set their hours once" } });
  fireEvent.change(screen.getByLabelText("New story, so that"), { target: { value: "they're bookable on day one" } });
  fireEvent.click(screen.getByRole("button", { name: "Add story" }));
  await wait();
  expect(lastSavedData().jobStories.at(-1)).toMatchObject({ when: "a new clinician joins", want: "set their hours once", so: "they're bookable on day one" });
});

test("the coach scores an opportunity, keeping scores between 1 and 10", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_opportunity", payload: { name: "Online intake", importance: 15, satisfaction: 0 } }, "Score this opportunity");
  expect(lastSavedData().opportunities.at(-1)).toMatchObject({ name: "Online intake", importance: 10, satisfaction: 1 });
});

test("the coach adds a job story", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_job_story", payload: { when: "w", want: "x", so: "y" } }, "Add this job story");
  expect(lastSavedData().jobStories.at(-1)).toMatchObject({ when: "w", want: "x", so: "y" });
});

test("an importance typed above 10 saves as 10", async () => {
  renderFrameworkPage(JtbdWorkshop, { route: "jtbd-workshop", type: "jtbd_workshop", fixture: full });
  await frameReady();
  fireEvent.change(screen.getByLabelText("Importance, Leave calendar"), { target: { value: "15" } });
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().opportunities.find((o) => o.name === "Leave calendar").importance).toBe(10);
});
