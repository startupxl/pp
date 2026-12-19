import { test, expect } from "vitest";
import { analyzeHiring, defaultData, CONSENSUS } from "./model";

test("the defaults give 6.0 and a 2.8 spread", () => {
  const a = analyzeHiring(defaultData());
  expect(a.weightedScore.toFixed(1)).toBe("6.0");
  expect(a.scoreSpread.toFixed(1)).toBe("2.8");
  expect(a.consensus).toBe(CONSENSUS.disagree);
  expect(CONSENSUS.disagree).toBe("They disagree by more than 2 points: talk it through before deciding.");
});

test("ratings 5/4/2 at 40/30/30 give 7.6", () => {
  const a = analyzeHiring({
    criteria: [
      { weight: 40, rating: 5 },
      { weight: 30, rating: 4 },
      { weight: 30, rating: 2 },
    ],
  });
  expect(a.weightedScore.toFixed(1)).toBe("7.6");
  expect(a.consensus).toBe("They broadly agree.");
});

test("a criterion with no rating doesn't give NaN", () => {
  const a = analyzeHiring({ criteria: [{ weight: 50, rating: "" }, { weight: "", rating: 4 }], interviewers: [{ score: "" }, { score: 7 }] });
  expect(Number.isFinite(a.weightedScore)).toBe(true);
  expect(Number.isFinite(a.avgInterviewerScore)).toBe(true);
  expect(Number.isFinite(a.scoreSpread)).toBe(true);
});

test("an unrated criterion is skipped, so adding one doesn't drag the score down", () => {
  const d = defaultData();
  const a = analyzeHiring({ ...d, criteria: [...d.criteria, { id: "c4", label: "Communication", weight: 20, rating: "" }] });
  expect(a.weightedScore.toFixed(1)).toBe("6.0");
  expect(a.ratedCount).toBe(3);
  expect(a.totalWeight).toBe(120);
});
