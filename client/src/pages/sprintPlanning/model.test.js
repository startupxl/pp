import { test, expect } from "vitest";
import { healthFor, moveTask, sprintStats } from "./model";

test("health thresholds", () => {
  expect(healthFor(0, 60).label).toBe("Not started");
  expect(healthFor(61, 60).label).toBe("Overloaded");
  expect(healthFor(51, 60).label).toBe("Balanced");
  expect(healthFor(30, 60).label).toBe("Light");
  expect(healthFor(20, 60).label).toBe("Underused");
  expect(healthFor(10, 0).label).toBe("No capacity set");
});

test("utilisation is capped at 100 and a string capacity is read as a number", () => {
  expect(sprintStats({ capacity: "20", sprint: [{ points: 30 }] })).toMatchObject({ capacity: 20, committed: 30, utilizationPct: 100 });
});

test("moving a task keeps all its fields and appends it", () => {
  const data = { backlog: [{ key: "A" }, { key: "B", points: 5, assignee: "Tom", priority: "high" }], sprint: [{ key: "C" }] };
  const next = moveTask(data, "backlog", 1);
  expect(next.backlog).toEqual([{ key: "A" }]);
  expect(next.sprint).toEqual([{ key: "C" }, { key: "B", points: 5, assignee: "Tom", priority: "high" }]);
});
