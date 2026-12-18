import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/capacity_planning";
import CapacityPlanning from "./CapacityPlanning";

const open = (fixture) => renderFrameworkPage(CapacityPlanning, { route: "capacity-planning", type: "capacity_planning", fixture });

standardPageTests({
  Page: CapacityPlanning,
  route: "capacity-planning",
  type: "capacity_planning",
  full,
  edit: {
    name: "changing one person's allocated hours",
    run: async (s) => {
      const f = s.getByRole("spinbutton", { name: "Allocated hours, Aisha Khan" });
      fireEvent.change(f, { target: { value: "52" } });
      fireEvent.blur(f);
    },
    paths: ["members.1.allocatedHours"],
    expect: (saved) => expect(saved.members[1].allocatedHours).toBe(52),
  },
});

test("leads with team load and who to move hours between", async () => {
  open(full);
  await frameReady();
  // Tom 119%, Aisha 63%, Priya 92%, Leo 94% → average 92
  const answer = screen.getByRole("region", { name: "Team load" });
  expect(answer).toHaveTextContent("92%");
  expect(answer).toHaveTextContent("Reassign ~12h from Tom Reid (119%) to Aisha Khan (63%)");
});

test("a project with no total hours shows no NaN", async () => {
  open({ ...full, projects: [{ id: "p", name: "Unsized", totalHours: 0, allocatedHours: 4 }] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
});
