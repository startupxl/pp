import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData } from "../test/pageKit";
import { full } from "../fixtures/project_charter";
import ProjectCharter from "./ProjectCharter";

const open = (fixture) => renderFrameworkPage(ProjectCharter, { route: "project-charter", type: "project_charter", fixture });
const settle = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: ProjectCharter,
  route: "project-charter",
  type: "project_charter",
  full,
  edit: {
    name: "ticking a success criterion",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Done, Reception staff trained at every clinic" })),
    paths: ["successCriteria.1.done"],
    expect: (saved) => expect(saved.successCriteria[1].done).toBe(true),
  },
});

test("leads with how complete the charter is", async () => {
  open(full);
  await frameReady();
  // purpose 100, objectives 100, milestones 33, criteria 50, risks 100, requirements 100 → 81
  expect(screen.getByRole("region", { name: "Charter complete" })).toHaveTextContent("81%");
  expect(screen.getByRole("navigation", { name: "Steps" })).toHaveTextContent("Success criteria");
});

test("an empty charter says what to do next", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Charter complete" })).toHaveTextContent("Next: write the purpose");
});

test("a stored 'In Progress' shows as 'In progress' and is saved back unchanged", async () => {
  open(full);
  await frameReady();
  const select = screen.getByRole("combobox", { name: "Status, All northern clinics live" });
  expect(select.selectedOptions[0].textContent).toBe("In progress");
  fireEvent.change(screen.getByRole("textbox", { name: "Purpose" }), { target: { value: "Updated purpose" } });
  await settle();
  expect(lastSavedData().milestones[1].status).toBe("In Progress");
});

test("a new milestone starts as Planned", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add a milestone" }));
  await settle();
  expect(lastSavedData().milestones.at(-1)).toMatchObject({ name: "", status: "Planned" });
});
