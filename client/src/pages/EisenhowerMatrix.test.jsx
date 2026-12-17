import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/eisenhower_matrix";
import EisenhowerMatrix from "./EisenhowerMatrix";

const open = (fixture) => renderFrameworkPage(EisenhowerMatrix, { route: "eisenhower-matrix", type: "eisenhower_matrix", fixture });

standardPageTests({
  Page: EisenhowerMatrix,
  route: "eisenhower-matrix",
  type: "eisenhower_matrix",
  full,
  edit: {
    name: "marking a task important",
    run: async (s) => fireEvent.click(s.getByRole("checkbox", { name: "Important, Reorder printer paper" })),
    paths: ["tasks.4.important"],
    expect: (saved) => expect(saved.tasks[4]).toMatchObject({ text: "Reorder printer paper", urgent: true, important: true }),
  },
});

test("leads with what to do first and sorts tasks into the four boxes", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Needs you now" })).toHaveTextContent("2 tasks");
  expect(within(screen.getByRole("list", { name: "Schedule" })).getByText("Draft next quarter's staffing plan")).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Drop" })).getByText("Tidy the shared drive")).toBeInTheDocument();
});

test("an empty document shows the samples and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByText("Respond to investor diligence request")).toBeInTheDocument();
  await expectNoSaveOnOpen();
});

test("has no AI panel of its own", async () => {
  open(full);
  await frameReady();
  expect(screen.queryByText(/AI Assist/i)).toBeNull();
});
