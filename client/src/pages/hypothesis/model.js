// Hypothesis: the page's existing confidence score and labels, in sentence case.
export function computeConfidence(assumptions = [], evidence = []) {
  const a = Array.isArray(assumptions) ? assumptions : [];
  const e = Array.isArray(evidence) ? evidence : [];
  const validatedRatio = a.length ? a.filter((x) => x?.validated).length / a.length : 0;
  const evidenceRatio = Math.min(1, e.length / 4);
  return Math.round(validatedRatio * 65 + evidenceRatio * 35);
}

export function confidenceLabel(score) {
  if (score >= 75) return "High confidence";
  if (score >= 45) return "Moderate confidence";
  if (score > 0) return "Low confidence";
  return "Not yet assessed";
}

export function statusLabel(stage) {
  if (stage === "validated") return "Validated";
  if (stage === "invalidated") return "Invalidated";
  return "In validation";
}

export const STAGES = [
  { value: "in-validation", label: "In validation" },
  { value: "validated", label: "Validated" },
  { value: "invalidated", label: "Invalidated" },
];

export const EVIDENCE_KINDS = [
  { value: "data", label: "Data or report", icon: "bar_chart" },
  { value: "interview", label: "Interviews", icon: "forum" },
  { value: "recording", label: "Recording", icon: "video_library" },
  { value: "other", label: "Other", icon: "attachment" },
];
