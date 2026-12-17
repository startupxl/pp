// Replacing a failing order system at a parts distributor.
export const title = "Replace the order system before peak season?";
export const full = {
  situation: "The 2014 order system fails about twice a month, for 3 hours each time.",
  situationPoints: ["Two outages a month since June", "Vendor support ends in March", ""],
  financialRiskPerHour: "12000",
  churnRisk: "High",
  opexWasteMonthly: "8000",
  impactNarrative: "Each outage stops 40 depots taking orders; two key accounts have complained in writing.",
  recommendation: "Move to a hosted order platform in two phases, starting with the busiest 10 depots.",
  steps: [
    { label: "Migrate 10 busiest depots", phase: "Phase 1" },
    { label: "Remaining 30 depots", phase: "Phase 2" },
  ],
  timeToValueMonths: "4",
};
export const sparse = {};
