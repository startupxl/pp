// A regional physiotherapy chain's scorecard.
export const title = "2027 scorecard";
export const full = {
  perspectives: [
    { id: "financial", name: "Financial", icon: "payments", kpis: [
      { id: "k1", label: "Revenue", current: 4.1, target: 4.0, unit: "$M" },
      { id: "k2", label: "Margin", current: 14, target: 18, unit: "%" },
    ] },
    { id: "customer", name: "Customer", icon: "group", kpis: [
      { id: "k3", label: "Net Promoter Score", current: 62, target: 60, unit: "" },
      { id: "k4", label: "Days to first appointment", current: 6, target: 3, unit: "d", lowerIsBetter: true },
    ] },
    { id: "internal_process", name: "Internal Process", icon: "settings_suggest", kpis: [
      { id: "k5", label: "Clinician utilisation", current: 78, target: 85, unit: "%" },
    ] },
    { id: "learning_growth", name: "Learning & Growth", icon: "psychology", kpis: [
      { id: "k6", label: "Training hours per clinician", current: 20, target: 0, unit: "h" },
    ] },
  ],
};
export const sparse = {};
