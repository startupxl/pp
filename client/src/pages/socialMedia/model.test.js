import { test, expect } from "vitest";
import { analyzeSocial, defaultData, READINESS_TEXT } from "./model";

test("the defaults are building momentum with 90 posts a month, 36 of them video", () => {
  const a = analyzeSocial(defaultData());
  expect(a.mappedCount).toBe(2);
  expect(a.readiness).toBe("building");
  expect(READINESS_TEXT[a.readiness]).toBe("Building momentum");
  expect(a.postsPerMonth).toBe(90);
  expect(a.videosPerMonth).toBe(36);
});

test("80% mapped with 3 pillars is launch ready; under half is early", () => {
  const channels = (n) => [0, 1, 2, 3, 4].map((i) => ({ mapped: i < n }));
  expect(analyzeSocial({ channels: channels(4), pillars: [1, 2, 3] }).readiness).toBe("launch");
  expect(analyzeSocial({ channels: channels(4), pillars: [1, 2] }).readiness).toBe("building");
  expect(analyzeSocial({ channels: channels(2), pillars: [1, 2, 3] }).readiness).toBe("early");
});

test("blank numbers and missing lists give 0, not NaN", () => {
  const a = analyzeSocial({ postingFrequency: "", videoRatio: null });
  expect([a.postsPerMonth, a.videosPerMonth, a.mappedPct, a.pillarCount]).toEqual([0, 0, 0, 0]);
});

test("no reach or engagement numbers are made up", () => {
  expect(Object.keys(analyzeSocial(defaultData())).join()).not.toMatch(/reach|engagement/i);
});

test("postingFrequency is posts a day, as in every document saved so far", () => {
  expect(analyzeSocial({ postingFrequency: 1, videoRatio: 0 }).postsPerMonth).toBe(30);
});
