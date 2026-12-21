import { num, numOrNull } from "../../lib/num";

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
  const avgProgress = Math.round(list.reduce((sum, kr) => sum + num(kr.progress), 0) / list.length);
  const confidence = (kr) => num(kr.confidence) || 1; // not set counts as full
  const weakest = [...list].sort((a, b) => num(a.progress) * confidence(a) - num(b.progress) * confidence(b))[0];
  let insight;
  if (num(weakest.progress) < 50 || confidence(weakest) < 0.5) {
    const conf = numOrNull(weakest.confidence) === null ? "not set" : `${Math.round(num(weakest.confidence) * 100)}%`;
    insight = `"${weakest.title || "This key result"}" is trailing at ${num(weakest.progress)}% with confidence ${conf}. Consider moving effort from stronger key results to unblock it.`;
  } else {
    insight = "All key results are tracking well toward target. Keep the current cadence of check-ins.";
  }
  return { avgProgress, insight, weakest };
}
