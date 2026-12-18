import { test, expect } from "vitest";
import { analyzeSkills, removeSkill } from "./model";

test("team skill level, gaps and single points of failure", () => {
  const a = analyzeSkills(["Coding", "Design"], [
    { name: "m1", levels: { Coding: 4, Design: 1 } },
    { name: "m2", levels: { Coding: 1, Design: 1 } },
  ]);
  expect(a.velocity).toBe(44);
  expect(a.gaps).toEqual([{ skill: "Design", avg: 1, tier: "Critical" }]);
  expect(a.singlePoints).toEqual(["Coding"]);
});

test("removing a skill removes it from every member", () => {
  const next = removeSkill(["A", "B"], [{ levels: { A: 2, B: 3 } }], 0);
  expect(next).toEqual({ skills: ["B"], members: [{ levels: { B: 3 } }] });
});
