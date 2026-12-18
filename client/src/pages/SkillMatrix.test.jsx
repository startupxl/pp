import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/skill_matrix";
import SkillMatrix from "./SkillMatrix";

const open = (fixture) => renderFrameworkPage(SkillMatrix, { route: "skill-matrix", type: "skill_matrix", fixture });

standardPageTests({
  Page: SkillMatrix,
  route: "skill-matrix",
  type: "skill_matrix",
  full,
  edit: {
    name: "setting one person's level in one skill",
    run: async (s) => fireEvent.change(s.getByRole("combobox", { name: "Aisha Khan's Security level" }), { target: { value: "3" } }),
    paths: ["members.2.levels.Security"],
    expect: (saved) => expect(saved.members[2].levels.Security).toBe(3),
  },
});

test("leads with skill gaps, team level and single points of failure", async () => {
  open(full);
  await frameReady();
  // Security 1 and SQL 1.75 → critical; React and Customer research 2.25 → moderate; Design 2.5 → not a gap
  const gaps = screen.getByRole("region", { name: "Skill gaps" });
  expect(gaps).toHaveTextContent("4");
  expect(gaps).toHaveTextContent(/Security/);
  expect(screen.getByRole("region", { name: "Team skill level" })).toHaveTextContent("49%");
  expect(screen.getByRole("region", { name: "Only one person can do it" })).toHaveTextContent("SQL");
  expect(screen.queryByText(/Velocity/)).toBeNull();
});

test("an empty document shows the default skills and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByText("Coding")).toBeInTheDocument();
  await expectNoSaveOnOpen();
});
