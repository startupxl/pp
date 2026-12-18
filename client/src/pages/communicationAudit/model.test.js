import { test, expect } from "vitest";
import { analyzeAudit } from "./model";

test("averages the scores and names the weakest", () => {
  const a = analyzeAudit({ scores: { clarity: 80, tone: 75, conciseness: 60 } });
  expect(a.avg).toBe(72);
  expect(a.weakestLabel).toBe("Conciseness");
  expect(a.summary).toMatch(/^Weakest: Conciseness/);
});

test("the most used phrase goes into the summary", () => {
  const a = analyzeAudit({ scores: { clarity: 80 }, redundantTerms: [{ id: "a", term: "synergy", count: 2 }, { id: "b", term: "seamless", count: 9 }] });
  expect(a.summary).toContain('"seamless"');
});

test("blank and missing scores are skipped, not counted as 0", () => {
  const a = analyzeAudit({ scores: { clarity: "", tone: undefined, conciseness: 60 } });
  expect(a.avg).toBe(60);
  expect(a.summary).not.toMatch(/NaN/);
});

test("a score stored as text still counts", () => {
  expect(analyzeAudit({ scores: { clarity: "70" } }).avg).toBe(70);
});

test("no scores at all has no content", () => {
  expect(analyzeAudit({ scores: { clarity: "" } }).hasContent).toBe(false);
});
