// Decision (SIR): the page's existing defaults, confidence, ROI and summary.
// Only change: list items that aren't text count as empty instead of crashing.
export function defaultSir() {
  return {
    situation: "",
    situationPoints: ["", "", ""],
    financialRiskPerHour: "",
    churnRisk: "Medium",
    opexWasteMonthly: "",
    impactNarrative: "",
    recommendation: "",
    steps: [
      { label: "", phase: "Phase 1" },
      { label: "", phase: "Phase 2" },
    ],
    timeToValueMonths: "",
  };
}

export const CHURN_LEVELS = ["Low", "Medium", "High"];

// Deterministic heuristic — no external LLM call.
const str = (v) => (v === undefined || v === null ? "" : String(v));

/** The page's existing load-time fill-ins, applied to the saved data. */
export function normalizeSir(stored = {}) {
  const merged = { ...defaultSir(), ...stored };
  if (!Array.isArray(merged.situationPoints) || merged.situationPoints.length === 0) merged.situationPoints = ["", "", ""];
  if (!Array.isArray(merged.steps) || merged.steps.length === 0) merged.steps = [{ label: "", phase: "Phase 1" }, { label: "", phase: "Phase 2" }];
  if (!["Low", "Medium", "High"].includes(merged.churnRisk)) merged.churnRisk = "Medium";
  return merged;
}

export function analyzeSir(input = {}) {
  const data = normalizeSir(input);
  const fields = [
    data.situation,
    data.impactNarrative,
    data.recommendation,
    data.financialRiskPerHour,
    data.opexWasteMonthly,
    data.timeToValueMonths,
  ];
  const filledCount = fields.filter((f) => String(f || "").trim().length > 0).length;
  const pointsFilled = data.situationPoints.filter((p) => str(p).trim()).length;
  const stepsFilled = data.steps.filter((s) => str(s?.label).trim()).length;

  const completeness = (filledCount / fields.length) * 55;
  const pointsScore = Math.min(20, pointsFilled * 7);
  const stepsScore = Math.min(15, stepsFilled * 7.5);
  const numericBonus =
    (Number(data.financialRiskPerHour) > 0 ? 5 : 0) + (Number(data.opexWasteMonthly) > 0 ? 5 : 0);

  const confidence = Math.max(5, Math.min(99, Math.round(completeness + pointsScore + stepsScore + numericBonus)));

  const riskPerHour = Number(data.financialRiskPerHour) || 0;
  const opexWaste = Number(data.opexWasteMonthly) || 0;
  const monthsToValue = Number(data.timeToValueMonths) || 0;

  // Simple ROI heuristic: annualized avoided downtime cost (assume 8hrs/yr risk exposure)
  // plus annualized opex waste eliminated, relative to a modeled implementation cost proxy
  // (opex waste x 6 months as a stand-in "cost of change").
  const annualizedRiskAvoided = riskPerHour * 8;
  const annualizedOpexSaved = opexWaste * 12;
  const modeledCost = Math.max(1, opexWaste * 6 || annualizedRiskAvoided * 0.1 || 1000);
  const roi = Math.round(((annualizedRiskAvoided + annualizedOpexSaved) / modeledCost) * 100);

  const churnScoreMap = { Low: 20, Medium: 55, High: 85 };
  const riskFactor = confidence >= 70 && churnScoreMap[data.churnRisk] < 70 ? "Low (Managed)" : churnScoreMap[data.churnRisk] >= 70 ? "Elevated" : "Moderate";

  let summary = "Fill in Situation, Impact, and Recommendation to generate an executive summary.";
  if (filledCount >= 3) {
    const riskText = riskPerHour > 0 ? `an estimated $${riskPerHour.toLocaleString()}/hr exposure` : "meaningful operational exposure";
    const opexText = opexWaste > 0 ? ` and $${opexWaste.toLocaleString()}/mo in avoidable OpEx` : "";
    summary = `The data suggests ${data.churnRisk.toLowerCase()} churn risk alongside ${riskText}${opexText}. ${
      str(data.recommendation).trim() || "A recommendation has not been made yet."
    } ${monthsToValue > 0 ? `Time to value is estimated at ${monthsToValue} month${monthsToValue === 1 ? "" : "s"}.` : ""}`.trim();
  }

  return {
    confidence,
    roi: Number.isFinite(roi) && roi > 0 ? roi : 0,
    riskFactor,
    summary,
    monthsToValue,
  };
}

