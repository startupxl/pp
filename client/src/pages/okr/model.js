// The OKR page's rules, unchanged from the original page (labels in sentence case).
export function statusFor(avgProgress) {
  if (avgProgress >= 70) return { label: "On track", tone: "bg-success-tint text-success-ink" };
  if (avgProgress >= 40) return { label: "At risk", tone: "bg-warn-tint text-warn" };
  return { label: "Off track", tone: "bg-flag-tint text-flag" };
}

export function analyzeKeyResults(keyResults) {
  const list = Array.isArray(keyResults) ? keyResults : [];
  if (list.length === 0) {
    return { avgProgress: 0, insight: "Add key results to track progress against this objective." };
  }
  const avgProgress = Math.round(list.reduce((sum, kr) => sum + Number(kr.progress || 0), 0) / list.length);
  const weakest = [...list].sort(
    (a, b) => Number(a.progress || 0) * Number(a.confidence || 1) - Number(b.progress || 0) * Number(b.confidence || 1)
  )[0];
  let insight;
  if (Number(weakest.progress || 0) < 50 || Number(weakest.confidence || 1) < 0.5) {
    const conf = weakest.confidence === undefined || weakest.confidence === null || weakest.confidence === "" ? "not set" : `${Math.round(Number(weakest.confidence) * 100)}%`;
    insight = `"${weakest.title || "This key result"}" is trailing at ${weakest.progress || 0}% with confidence ${conf}. Consider moving effort from stronger key results to unblock it.`;
  } else {
    insight = "All key results are tracking well toward target. Keep the current cadence of check-ins.";
  }
  return { avgProgress, insight, weakest };
}
