import { test, expect } from "vitest";
import { analyzeCalendar, defaultData } from "./model";

test("the defaults have one of four published, and no busiest channel on a tie", () => {
  const a = analyzeCalendar(defaultData());
  expect([a.published, a.scheduled, a.draft, a.total]).toEqual([1, 2, 1, 4]);
  expect(a.completion).toBe(25);
  expect(a.busiestChannel).toBeNull();
});

test("an unknown channel or status counts in the total only", () => {
  const a = analyzeCalendar({ items: [{ channel: "podcast", status: "review" }, { channel: "email", status: "published" }] });
  expect(a.total).toBe(2);
  expect(a.completion).toBe(50);
  expect([a.scheduled, a.draft]).toEqual([0, 0]);
  expect(a.unlisted).toBe(1);
  expect(a.busiestChannel).toBeNull();
});

test("missing items don't throw", () => {
  expect(analyzeCalendar({}).completion).toBe(0);
  expect(analyzeCalendar({ items: [null] }).total).toBe(1);
});

test("the busiest channel is the outright leader, listed or not", () => {
  const top = (...channels) => analyzeCalendar({ items: channels.map((channel) => ({ channel })) }).busiestChannel;
  expect(top("blog", "blog", "email")).toBe("Blog");
  expect(top("podcast", "podcast", "email")).toBe("podcast");
});
