import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, mockApi } from "../test/pageKit";
import { full } from "../fixtures/project_workspace";
import ProjectWorkspace from "./ProjectWorkspace";

const open = (fixture) => renderFrameworkPage(ProjectWorkspace, { route: "project-workspace", type: "project_workspace", fixture });

standardPageTests({
  Page: ProjectWorkspace,
  route: "project-workspace",
  type: "project_workspace",
  full,
  edit: {
    name: "updating one task's progress",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Progress, Fit out treatment rooms" }), { target: { value: "60" } }),
    paths: ["tasks.1.progress"],
    expect: (saved) => expect(saved.tasks[1].progress).toBe(60),
  },
});

test("leads with the finish date and a summary", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Finishes" });
  expect(answer).toHaveTextContent(/Apr 6, 2026|6 Apr 2026/);
  expect(answer).toHaveTextContent("4 tasks, 1 milestone, 41% done on average");
});

test("a task with no start date shows no NaN or Invalid Date", async () => {
  open({ tasks: [{ id: "x", name: "Unscheduled", start: "", duration: 3, progress: 0, milestone: false }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Invalid Date/);
});

test("a start date saves when you leave the field, not while the year is half typed", async () => {
  open(full);
  await frameReady();
  const f = screen.getByLabelText("Start date, Sign the lease");
  fireEvent.change(f, { target: { value: "0002-03-02" } });
  await new Promise((r) => setTimeout(r, 650));
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
  fireEvent.change(f, { target: { value: "2026-03-04" } });
  fireEvent.blur(f);
  await new Promise((r) => setTimeout(r, 650));
  expect(lastSavedData().tasks[0].start).toBe("2026-03-04");
});
