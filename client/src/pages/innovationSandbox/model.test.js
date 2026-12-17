import { test, expect } from "vitest";
import { analyzeSandbox, promote, retire } from "./model";
import { full } from "../../fixtures/innovation_sandbox";

test("keeps the page's average, ready and needs-attention reads", () => {
  const a = analyzeSandbox(full);
  expect(a.avgScore).toBeCloseTo(6.2, 5);
  expect(a.readyToPromote.map((h) => h.id)).toEqual(["h1"]);
  expect(a.needsAttention.map((h) => h.id)).toEqual(["h3"]);
});

test("promote moves the idea to the roadmap and keeps everything else", () => {
  const next = promote(full, 0, 7);
  expect(next.hypotheses.map((h) => h.id)).toEqual(["h2", "h3"]);
  expect(next.promoted.at(-1)).toEqual({ id: "p7", title: "Per-seat pricing for clinics under 20 staff", status: "Backlog" });
  expect(next.graveyard).toBe(full.graveyard);
  expect(next.researchSnippets).toBe(full.researchSnippets);
});

test("retire moves the idea to the graveyard with a date", () => {
  const next = retire(full, 2, new Date(2026, 11, 17));
  expect(next.graveyard.at(-1)).toMatchObject({ title: "Reseller deal with practice-management vendors", reason: "Deprioritized", date: "Dec 2026" });
  expect(next.promoted).toBe(full.promoted);
});

test("an old document missing lists doesn't crash", () => {
  expect(promote({ hypotheses: [{ title: "x" }] }, 0, 1).promoted).toHaveLength(1);
  expect(analyzeSandbox({}).avgScore).toBe(0);
});
