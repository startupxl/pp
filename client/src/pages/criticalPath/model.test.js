import { test, expect } from "vitest";
import { computeCPM, removeTask, riskFor } from "./model";

const tasks = [
  { id: "A", name: "A", duration: 3, dependencies: [] },
  { id: "B", name: "B", duration: 2, dependencies: ["A"] },
  { id: "C", name: "C", duration: 1, dependencies: ["A"] },
  { id: "D", name: "D", duration: 4, dependencies: ["B", "C"] },
];

test("project length, critical tasks and slack", () => {
  const r = computeCPM(tasks);
  expect(r.projectDuration).toBe(9);
  expect(r.results.filter((t) => t.critical).map((t) => t.id)).toEqual(["A", "B", "D"]);
  expect(r.results.find((t) => t.id === "C").slack).toBe(1);
  expect(riskFor(r.results.find((t) => t.id === "C")).label).toBe("Medium");
});

test("a dependency cycle finishes without NaN", () => {
  const r = computeCPM([{ id: "A", duration: 2, dependencies: ["B"] }, { id: "B", duration: 3, dependencies: ["A"] }]);
  expect(Number.isFinite(r.projectDuration)).toBe(true);
  for (const t of r.results) expect(Number.isFinite(t.slack)).toBe(true);
});

test("removing a task drops it from others' dependencies", () => {
  expect(removeTask(tasks, 0).map((t) => t.dependencies)).toEqual([[], [], ["B", "C"]]);
});
