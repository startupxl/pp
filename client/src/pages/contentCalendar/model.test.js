import { test, expect } from "vitest";
import { analyzeCalendar, defaultData } from "./model";

test("the defaults have one of four published, blog first on a tie", () => {
  const a = analyzeCalendar(defaultData());
  expect([a.published, a.scheduled, a.draft, a.total]).toEqual([1, 2, 1, 4]);
  expect(a.completion).toBe(25);
  expect(a.busiestChannel.id).toBe("blog");
});

test("an unknown channel or status counts in the total only", () => {
  const a = analyzeCalendar({ items: [{ channel: "podcast", status: "review" }, { channel: "email", status: "published" }] });
  expect(a.total).toBe(2);
  expect(a.completion).toBe(50);
  expect([a.scheduled, a.draft]).toEqual([0, 0]);
  expect(a.busiestChannel.id).toBe("email");
});

test("missing items don't throw", () => {
  expect(analyzeCalendar({}).completion).toBe(0);
  expect(analyzeCalendar({ items: [null] }).total).toBe(1);
});
