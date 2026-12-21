import { test, expect } from "vitest";
import { analyzeLeads, defaultData } from "./model";

test("the defaults have one hot lead of three, LinkedIn first on a tie", () => {
  const a = analyzeLeads(defaultData());
  expect(a.hotCount).toBe(1);
  expect(a.total).toBe(3);
  expect(a.topSource).toEqual({ source: "LinkedIn", count: 1 });
  expect(a.maxCount).toBe(1);
});

test("a source outside the list is counted in the total but not in the bars", () => {
  const a = analyzeLeads({ leads: [{ source: "Podcast", status: "Lukewarm" }, { source: "Referral", status: "Hot" }] });
  expect(a.total).toBe(2);
  expect(a.bySource.map((s) => s.count)).toEqual([0, 1, 0, 0]);
  expect(a.topSource.source).toBe("Referral");
});

test("missing leads don't throw", () => {
  expect(analyzeLeads({}).total).toBe(0);
  expect(analyzeLeads({ leads: [null] }).total).toBe(1);
});
