import { test, expect } from "vitest";
import { analyzeRaci, removePerson } from "./model";

const people = [{ id: "a", name: "Ana" }, { id: "b", name: "Ben" }];
const tasks = [
  { name: "One", assignments: { a: "A", b: "R" } },
  { name: "Two", assignments: { a: "A", b: "A" } },
  { name: "Three", assignments: { a: "R", b: "C" } },
];

test("counts tasks without exactly one Accountable person", () => {
  const r = analyzeRaci(people, tasks);
  expect(r.ambiguous).toBe(2);
  expect(r.ambiguityScore).toBe(67);
});

test("names someone Accountable for half or more of the tasks", () => {
  expect(analyzeRaci(people, tasks).bottleneckMessage).toBe("Ana is Accountable for 67% of tasks. Consider delegating some ownership.");
});

test("removing a person drops their key from every task", () => {
  const next = removePerson({ people, tasks }, 1);
  expect(next.people).toEqual([{ id: "a", name: "Ana" }]);
  expect(next.tasks.map((t) => t.assignments)).toEqual([{ a: "A" }, { a: "A" }, { a: "R" }]);
});
