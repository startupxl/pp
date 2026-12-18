export const DOMAINS = {
  clear: { label: "Clear", response: "Sense, categorise, respond", desc: "Cause and effect are obvious. Apply known best practice.", tone: "success" },
  complicated: { label: "Complicated", response: "Sense, analyse, respond", desc: "Cause and effect need expert analysis. Apply good practice from experts.", tone: "accent" },
  complex: { label: "Complex", response: "Probe, sense, respond", desc: "Cause and effect are only clear in hindsight. Run safe-to-fail experiments.", tone: "warn" },
  chaotic: { label: "Chaotic", response: "Act, sense, respond", desc: "No clear cause and effect. Act first to stabilise, then find order.", tone: "flag" },
};

export const SAMPLE_SITUATIONS = [
  { id: "s1", text: "Onboarding flow has a known bug pattern with a documented fix", domain: "clear" },
  { id: "s2", text: "Choosing a database migration strategy for a well-understood schema change", domain: "complicated" },
  { id: "s3", text: "Predicting how users will react to a new pricing model", domain: "complex" },
  { id: "s4", text: "Production outage during a live investor demo", domain: "chaotic" },
];

// Rule-based, unchanged from the old page.
export function analyzeCynefin(data = {}) {
  const situations = Array.isArray(data.situations) ? data.situations : [];
  const counts = { clear: 0, complicated: 0, complex: 0, chaotic: 0 };
  situations.forEach((s) => {
    if (isDomain(s?.domain)) counts[s.domain]++;
  });
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { counts, dominant: dominant && dominant[1] > 0 ? dominant[0] : null };
}

/** Situations per domain with their positions; anything else goes to `other`. */
/** True only for the four real domains (not "toString" and other built-in names). */
export const isDomain = (d) => typeof d === "string" && Object.hasOwn(DOMAINS, d);

export function groupByDomain(situations) {
  const g = { clear: [], complicated: [], complex: [], chaotic: [], other: [] };
  (Array.isArray(situations) ? situations : []).forEach((s, index) => {
    (g[isDomain(s?.domain) ? s.domain : "other"]).push({ s, index });
  });
  return g;
}
