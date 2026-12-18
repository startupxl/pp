import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData } from "../test/pageKit";
import { full } from "../fixtures/raci";
import Raci from "./Raci";

const open = (fixture) => renderFrameworkPage(Raci, { route: "raci", type: "raci", fixture });

standardPageTests({
  Page: Raci,
  route: "raci",
  type: "raci",
  full,
  edit: {
    name: "setting one person's role in one task",
    run: async (s) => fireEvent.change(s.getByRole("combobox", { name: "Tom Reid's role in Train reception staff" }), { target: { value: "R" } }),
    paths: ["tasks.2.assignments.p2"],
    expect: (saved) => expect(saved.tasks[2].assignments).toEqual({ p1: "I", p3: "A", p2: "R" }),
  },
});

test("leads with tasks that lack one clear owner", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Tasks without one clear owner" });
  expect(answer).toHaveTextContent("1 of 4");
  expect(answer).toHaveTextContent("Priya Shah is Accountable for 75% of tasks");
});

test("removing a person removes their roles too", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove Aisha Khan" }));
  await new Promise((r) => setTimeout(r, 650));
  const saved = lastSavedData();
  expect(saved.people.map((p) => p.id)).toEqual(["p1", "p2"]);
  expect(saved.tasks[2].assignments).toEqual({ p1: "I" });
});
