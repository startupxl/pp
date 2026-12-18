export const SCORE_META = {
  clarity: { label: "Clarity", hint: "Reading ease and structure" },
  tone: { label: "Tone consistency", hint: "Sentiment and voice drift" },
  conciseness: { label: "Conciseness", hint: "Passive voice and filler" },
};

const DEFAULT_SCORES = { clarity: 80, tone: 75, conciseness: 60 };

/** Defaults in memory only; a stored value is never replaced. */
export function withDefaults(data) {
  const d = data || {};
  return {
    ...d,
    scores: d.scores && typeof d.scores === "object" ? d.scores : DEFAULT_SCORES,
    redundantTerms: Array.isArray(d.redundantTerms) ? d.redundantTerms : [],
    rewrites: Array.isArray(d.rewrites) ? d.rewrites : [],
  };
}

// A score counts when it's a finite number or numeric text; blank or missing is "not set".
export const scoreOf = (v) => (v === "" || v === null || v === undefined ? null : Number.isFinite(Number(v)) ? Number(v) : null);

// Rule-based read, as before, without counting blank scores as 0.
export function analyzeAudit(data) {
  const entries = Object.entries(data?.scores || {})
    .map(([k, v]) => [k, scoreOf(v)])
    .filter(([, v]) => v !== null);
  if (entries.length === 0) {
    return { hasContent: false, summary: "Score clarity, tone and conciseness to see the overall read." };
  }
  const avg = Math.round(entries.reduce((a, [, v]) => a + v, 0) / entries.length);
  const weakest = [...entries].sort((a, b) => a[1] - b[1])[0];
  const weakestLabel = SCORE_META[weakest[0]]?.label || weakest[0];

  const rewrites = Array.isArray(data.rewrites) ? data.rewrites : [];
  const applied = rewrites.filter((r) => r?.applied).length;
  const terms = Array.isArray(data.redundantTerms) ? data.redundantTerms : [];
  const topTerm = [...terms].sort((a, b) => (Number(b?.count) || 0) - (Number(a?.count) || 0))[0];

  let summary = `Weakest: ${weakestLabel} (${weakest[1]}/100).`;
  if (topTerm?.term) summary += ` "${topTerm.term}" is the most repeated phrase (${Number(topTerm.count) || 0} times).`;
  if (rewrites.length > 0) summary += ` ${applied} of ${rewrites.length} rewrites applied.`;

  return { hasContent: true, summary, avg, weakestLabel, applied, totalRewrites: rewrites.length, topTerm };
}
