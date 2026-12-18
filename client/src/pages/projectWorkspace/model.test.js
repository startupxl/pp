import { test, expect } from "vitest";
import { computeTimeline, finishDate } from "./model";

const today = new Date("2026-03-05T00:00:00");
const tasks = [
  { name: "A", start: "2026-03-02", duration: 5 },
  { name: "B", start: "2026-03-10", duration: 10 },
  { name: "Launch", start: "2026-03-12", duration: 0, milestone: true },
];

test("the range starts at the earliest task and runs past the latest end", () => {
  const t = computeTimeline(tasks, today);
  expect(t.rangeStart.toDateString()).toBe(new Date("2026-03-02T00:00:00").toDateString());
  expect(t.totalDays).toBe(21);
  expect(t.tasks[2].width).toBe(0);
  expect(t.tasks[1].left).toBe(8 * 24);
});

test("the finish date is the latest start plus duration", () => {
  expect(finishDate(tasks, today).toDateString()).toBe(new Date("2026-03-20T00:00:00").toDateString());
});

test("an empty start date falls back to today without NaN", () => {
  const t = computeTimeline([{ name: "X", start: "", duration: 3 }], today);
  expect(t.rangeStart.toDateString()).toBe(today.toDateString());
  expect(Number.isFinite(t.tasks[0].left)).toBe(true);
  expect(finishDate([{ start: "", duration: 3 }], today).toDateString()).toBe(new Date("2026-03-08T00:00:00").toDateString());
});

test("a start year before 1900 (a half-typed year) falls back to today", () => {
  const t = computeTimeline([{ name: "X", start: "0002-03-02", duration: 3 }], today);
  expect(t.rangeStart.toDateString()).toBe(today.toDateString());
  expect(t.totalDays).toBeLessThan(400);
});

test("a duration that isn't a number counts as 0, not NaN", () => {
  expect(finishDate([{ start: "2026-03-02", duration: "abc" }], today).toDateString()).toBe(new Date("2026-03-02T00:00:00").toDateString());
});
