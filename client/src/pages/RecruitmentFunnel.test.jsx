import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/recruitment_funnel";
import RecruitmentFunnel from "./RecruitmentFunnel";

const open = (fixture, planName) => renderFrameworkPage(RecruitmentFunnel, { route: "recruitment-funnel", type: "recruitment_funnel", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: RecruitmentFunnel,
  route: "recruitment-funnel",
  type: "recruitment_funnel",
  full,
  edit: {
    name: "editing Interviewed's count",
    run: async (s) => fireEvent.change(s.getByLabelText("Count, Interviewed"), { target: { value: "50" } }),
    paths: ["stages.2.count"],
    expect: (saved) => expect(saved.stages[2].count).toBe(50),
  },
});

test("leads with applicant-to-hire and the biggest drop", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Applicant to hire" });
  expect(answer).toHaveTextContent("1.0%");
  expect(answer).toHaveTextContent("Biggest drop: Applied to Screened (11.9% move on).");
  expect(screen.getByText("11.9% from Applied")).toBeInTheDocument();
});

test("adding a stage keeps every other field", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New stage"), { target: { value: "Started" } });
  fireEvent.change(screen.getByLabelText("New stage, count"), { target: { value: "11" } });
  fireEvent.click(screen.getByRole("button", { name: "Add stage" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.stages.at(-1)).toMatchObject({ label: "Started", count: 11 });
  expect(saved.stages.slice(0, 5)).toEqual(full.stages);
  expectOriginalFieldsKept(full, saved, ["stages"]);
});

test("removing stage 2 keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove stage 2" }));
  await wait();
  expect(lastSavedData().stages.map((s) => s.label)).toEqual(["Applied", "Interviewed", "Offered", "Hired"]);
});

test("names the top source with its share", async () => {
  open(full);
  await frameReady();
  expect(screen.getByText(/LinkedIn brings the most candidates \(45\.7%\)/)).toBeInTheDocument();
});

test("a blank count after 0 shows a dash, not NaN", async () => {
  open({ stages: [{ id: "a", label: "Applied", count: 0 }, { id: "b", label: "Screened", count: "" }], sources: [] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity/);
  expect(screen.getByText("—")).toBeInTheDocument();
});

test("days to hire saves as a number", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Days to hire"), { target: { value: "30" } });
  await wait();
  expect(lastSavedData().timeToHireDays).toBe(30);
});

test("the coach adds a source", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_source", payload: { name: "Meetups", count: "40" } }, "Add this source");
  expect(lastSavedData().sources.at(-1)).toMatchObject({ name: "Meetups", count: 40 });
});
