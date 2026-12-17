// A meal-kit company testing a cheaper plan.
export const title = "Will a 2-meal plan win back lapsed customers?";
export const full = {
  hypothesis: "If we offer lapsed customers a 2-meal plan at £24 a week, 15% of them will reactivate within 30 days.",
  stage: "in-validation",
  assumptions: [
    { id: "a1", text: "Price, not taste, is why most customers left", validated: true },
    { id: "a2", text: "Two meals a week is enough to feel worth it", validated: false },
    { id: "a3", text: "Margins hold at £24 for two meals", validated: true },
  ],
  testDesign: { methodology: "Email offer to a random half of 6,000 lapsed customers", duration: "30 days", note: "Hold out the other half as control." },
  successCriteria: { primaryMetric: "15% reactivation", primaryMetricDetail: "Orders placed within 30 days of the email", adoptionGoal: ">60% stay 4 weeks", adoptionGoalDetail: "Still subscribed after four deliveries" },
  evidence: [
    { id: "e1", name: "Exit survey, 1,240 replies", kind: "data", note: "52% named price as the main reason." },
    { id: "e2", name: "Eight customer calls", kind: "interview", note: "" },
  ],
};
export const sparse = {};
