import { test, expect } from "vitest";
import { analyzeInvestorRelations, defaultData } from "./model";

test("the defaults: 67% ready, moderate dilution risk (founders 52.4%)", () => {
  const a = analyzeInvestorRelations(defaultData());
  expect(a.updateProgress).toBe(67);
  expect(a.dilutionRisk).toBe("moderate");
  expect(a.runwayFlag).toBe("healthy");
});

test("founders at 45% is high risk, at 65% low", () => {
  expect(analyzeInvestorRelations({ capTable: [{ holder: "Founders", pct: 45 }] }).dilutionRisk).toBe("high");
  expect(analyzeInvestorRelations({ capTable: [{ holder: "Founders", pct: 65 }] }).dilutionRisk).toBe("low");
});

test("missing update sections give 0% without throwing", () => {
  expect(analyzeInvestorRelations({ updateSections: undefined }).updateProgress).toBe(0);
});

test("a blank runway has no flag instead of 'critical'", () => {
  expect(analyzeInvestorRelations({ runwayMonths: "" }).runwayFlag).toBeNull();
  expect(analyzeInvestorRelations({ runwayMonths: 4 }).runwayFlag).toBe("critical");
  expect(analyzeInvestorRelations({ runwayMonths: "9" }).runwayFlag).toBe("watch");
});

test("ownership totals skip odd values", () => {
  expect(analyzeInvestorRelations({ capTable: [{ holder: "A", pct: "x" }, { holder: "B", pct: 40 }] }).totalPct).toBe(40);
});

test("new documents don't claim automation or a made-up log", () => {
  const d = defaultData();
  expect(d.activity).toEqual([]);
  expect(JSON.stringify(d)).not.toMatch(/Auto-generated|synced/i);
});
