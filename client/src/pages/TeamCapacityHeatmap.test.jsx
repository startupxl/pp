import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/team_capacity_heatmap";
import TeamCapacityHeatmap from "./TeamCapacityHeatmap";

const open = (fixture, planName) => renderFrameworkPage(TeamCapacityHeatmap, { route: "team-capacity-heatmap", type: "team_capacity_heatmap", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: TeamCapacityHeatmap,
  route: "team-capacity-heatmap",
  type: "team_capacity_heatmap",
  full,
  edit: {
    name: "editing Marketing week 3",
    run: async (s) => fireEvent.change(s.getByLabelText("Marketing, Jan 20 hours"), { target: { value: "38" } }),
    paths: ["departments.2.hours.2"],
    expect: (saved) => expect(saved.departments[2].hours[2]).toBe(38),
  },
});

test("leads with overall utilisation and the most stretched team", async () => {
  open({});
  await frameReady();
  const answer = screen.getByRole("region", { name: "Team utilisation" });
  expect(answer).toHaveTextContent("109%");
  expect(answer).toHaveTextContent("Most stretched: Engineering at 127% of capacity.");
  expect(screen.getAllByText("Over").length).toBeGreaterThan(0);
});

test("removing week 2 removes that hour from every team and keeps the rest", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove week 2" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.weeks).toEqual(["Jan 6", "Jan 20", "Jan 27", "Feb 3"]);
  expect(saved.departments.map((d) => d.hours)).toEqual([
    [42, 52, 60, 48],
    [58, 65, 55, 45],
    [30, 35, 42, 45],
    [36, 41, 39, 37],
  ]);
  expect(saved.departments[0]).toMatchObject({ id: "dep1", name: "Product Design", capacityHours: 45 });
  expect(saved.openHeadcount).toBe(4);
});

test("adding a week adds a 0 for every team", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add week" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.weeks.at(-1)).toBe("Wk 6");
  expect(saved.departments.every((d) => d.hours.length === 6 && d.hours[5] === 0)).toBe(true);
});

test("open roles can be edited", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Open roles"), { target: { value: "5" } });
  await wait();
  expect(lastSavedData().openHeadcount).toBe(5);
  expectOriginalFieldsKept(full, lastSavedData(), ["openHeadcount"]);
});

test("a team with no hours shows empty cells and saves a padded list when filled", async () => {
  open({ ...full, departments: [{ id: "x", name: "Ops", capacityHours: 0 }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined/);
  fireEvent.change(screen.getByLabelText("Ops, Jan 20 hours"), { target: { value: "12" } });
  await wait();
  expect(lastSavedData().departments[0].hours).toEqual([0, 0, 12]);
});

test("the coach adds a team with an hour slot for every week", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_department", payload: { name: "Sales", capacityHours: "40" } }, "Add this team");
  expect(lastSavedData().departments.at(-1)).toMatchObject({ name: "Sales", capacityHours: 40, hours: [0, 0, 0, 0, 0] });
});

test("every heatmap column and row has a header", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("columnheader", { name: "Remove" })).toBeInTheDocument();
  expect(screen.getAllByRole("rowheader")).toHaveLength(4);
});

test("adding a week after removing one picks an unused label and pads short hour lists", async () => {
  open({ weeks: ["Wk 1", "Wk 2", "Wk 3"], departments: [{ id: "a", name: "Ops", capacityHours: 40, hours: [10, 20, 30] }, { id: "b", name: "Sales", capacityHours: 40 }] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove week 1" }));
  await wait();
  fireEvent.click(screen.getByRole("button", { name: "Add week" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.weeks).toEqual(["Wk 2", "Wk 3", "Wk 4"]);
  expect(saved.departments[0].hours).toEqual([20, 30, 0]);
  expect(saved.departments[1].hours).toEqual([0, 0, 0]);
});
