import { test, expect } from "vitest";
import { analyzeJtbd } from "./model";

test("opportunity score is importance plus the unmet gap", () => {
  const a = analyzeJtbd({ opportunities: [{ name: "Export", importance: 9, satisfaction: 4 }, { name: "Search", importance: 7, satisfaction: 6 }] });
  expect(a.opportunities.map((o) => [o.score, o.underserved])).toEqual([[14, true], [8, false]]);
  expect(a.topOpportunity.name).toBe("Export");
  expect(a.underservedCount).toBe(1);
});

test("odd values count as 0 and missing lists don't throw", () => {
  const a = analyzeJtbd({ opportunities: [{ importance: "", satisfaction: "x" }], jobStories: null });
  expect(a.opportunities[0].score).toBe(0);
  expect(a.storiesCount).toBe(0);
  expect(analyzeJtbd({}).topOpportunity).toBeNull();
});
