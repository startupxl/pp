export const ASK_WORDS = ["approve", "decide", "please", "need", "request", "recommend", "sign off", "confirm", "review by", "action required"];
export const HEDGE_WORDS = ["might", "maybe", "perhaps", "sort of", "kind of", "i think", "possibly", "somewhat", "just wanted to", "i was wondering"];

// Rule-based, unchanged from the old page.
export function analyzeBluf(data = {}) {
  const text = String(data.draftText ?? "").trim();
  if (!text) {
    return { hasContent: false, impact: 0, verbosity: "—", actionability: "—", bluf: "", subject: "", wordCount: 0, sentenceCount: 0 };
  }
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  const wordCount = words.length;
  const sentenceCount = sentences.length || 1;
  const avgSentenceLen = wordCount / sentenceCount;
  const lower = text.toLowerCase();
  const askHits = ASK_WORDS.filter((w) => lower.includes(w)).length;
  const hedgeHits = HEDGE_WORDS.filter((w) => lower.includes(w)).length;

  let verbosity = "Tight";
  if (avgSentenceLen > 28 || wordCount > 220) verbosity = "Heavy";
  else if (avgSentenceLen > 18 || wordCount > 120) verbosity = "Moderate";

  const actionScore = askHits * 2 - hedgeHits;
  let actionability = "Low";
  if (actionScore >= 3) actionability = "High";
  else if (actionScore >= 1) actionability = "Moderate";

  let impact = 50;
  const firstSentence = sentences[0] || "";
  const firstHasAsk = ASK_WORDS.some((w) => firstSentence.toLowerCase().includes(w));
  if (firstHasAsk) impact += 20;
  impact += Math.min(20, askHits * 7);
  impact -= Math.min(25, hedgeHits * 8);
  if (avgSentenceLen > 30) impact -= 15;
  else if (avgSentenceLen < 20) impact += 10;
  if (wordCount > 250) impact -= 10;
  impact = Math.max(5, Math.min(98, Math.round(impact)));

  let leadSentence = sentences.find((s) => ASK_WORDS.some((w) => s.toLowerCase().includes(w)));
  if (!leadSentence) leadSentence = firstSentence;
  const bluf = `BLUF: ${leadSentence.trim().replace(/^bluf:\s*/i, "")}`;

  const stripped = leadSentence.replace(/[^a-zA-Z0-9\s]/g, "").split(/\s+/).filter(Boolean).slice(0, 8).join(" ");
  const prefix = actionScore >= 1 ? "ACTION REQUIRED" : "FYI";
  const subject = String(data.subjectLine ?? "").trim() || `${prefix}: ${stripped}`;

  return { hasContent: true, impact, verbosity, actionability, bluf, subject, wordCount, sentenceCount, askHits, hedgeHits };
}
