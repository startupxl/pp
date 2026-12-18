import { test, expect } from "vitest";
import { analyzeBluf } from "./model";

test("leads with the sentence that carries the ask", () => {
  const a = analyzeBluf({ draftText: "Hope you're well. Please approve the Q3 budget by Friday." });
  expect(a.bluf).toBe("BLUF: Please approve the Q3 budget by Friday.");
  expect(a.subject).toBe("ACTION REQUIRED: Please approve the Q3 budget by Friday");
  expect(a.actionability).toBe("High");
  expect(a.verbosity).toBe("Tight");
  expect(a.impact).toBe(74);
});

test("a subject line overrides the suggestion", () => {
  expect(analyzeBluf({ draftText: "Please approve it.", subjectLine: "Approve: budget" }).subject).toBe("Approve: budget");
});

test("an empty draft has no content", () => {
  expect(analyzeBluf({ draftText: "" }).hasContent).toBe(false);
  expect(analyzeBluf({}).hasContent).toBe(false);
});
