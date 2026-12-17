import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/critical_path";
import CriticalPath from "./CriticalPath";

const open = (fixture) => renderFrameworkPage(CriticalPath, { route: "critical-path", type: "critical_path", fixture });

standardPageTests({
  Page: CriticalPath,
  route: "critical-path",
  type: "critical_path",
  full,
  edit: {
    name: "changing one task's duration",
    run: async (s) => {
      const f = s.getByRole("spinbutton", { name: "Duration in days, Hire the dental team" });
      fireEvent.change(f, { target: { value: "12" } });
      fireEvent.blur(f);
    },
    paths: ["tasks.2.duration"],
    expect: (saved) => expect(saved.tasks[2].duration).toBe(12),
  },
});

test("leads with the project length and the critical path", async () => {
  open(full);
  await frameReady();
  // lease 5 → fit-out 20 → X-ray 4 → open 1 = 30; hiring 15 + training 5 = 20 ends at 25, slack 4
  const answer = screen.getByRole("region", { name: "Project length" });
  expect(answer).toHaveTextContent("30 days");
  expect(answer).toHaveTextContent("Sign the lease → Fit out the treatment rooms → Install X-ray equipment → Open to patients");
  expect(screen.getByRole("region", { name: "On the critical path" })).toHaveTextContent("4 of 6 tasks");
  expect(screen.queryByText(/probability/i)).toBeNull();
});

test("a cycle in the dependencies shows no NaN", async () => {
  open({ tasks: [{ id: "a", name: "A", duration: 2, dependencies: ["b"] }, { id: "b", name: "B", duration: 3, dependencies: ["a"] }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
});
