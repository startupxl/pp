// Five Forces: the page's existing score (100 - average pressure) and bands.
export const FORCE_INFO = {
  rivalry: { name: "Competitive rivalry", question: "How hard do existing competitors fight on price and features?" },
  suppliers: { name: "Supplier power", question: "Can suppliers raise prices or limit what you get?" },
  buyers: { name: "Buyer power", question: "Can customers push prices down or switch easily?" },
  substitutes: { name: "Threat of substitutes", question: "Could customers solve the problem another way?" },
  newEntrants: { name: "Threat of new entrants", question: "How easily could a new company start competing?" },
};

export function sampleForces() {
  return [
    { id: "rivalry", label: "Competitive Rivalry", intensity: 65, note: "3-4 well-funded direct competitors, feature parity is common." },
    { id: "suppliers", label: "Supplier Power", intensity: 30, note: "Cloud infra and APIs are commoditized; low switching cost." },
    { id: "buyers", label: "Buyer Power", intensity: 55, note: "Enterprise buyers can negotiate hard; SMB buyers are price-sensitive." },
    { id: "substitutes", label: "Threat of Substitution", intensity: 45, note: "Spreadsheets and manual process are the default substitute." },
    { id: "newEntrants", label: "Threat of New Entry", intensity: 40, note: "Moderate technical barrier, low capital barrier." },
  ];
}

export const nameOf = (f) => FORCE_INFO[f?.id]?.name || f?.label || "Force";

export function intensityLabel(v) {
  const n = Number(v) || 0;
  if (n >= 70) return "High";
  if (n >= 40) return "Medium";
  return "Low";
}

export function verdictFor(avg) {
  if (avg <= 40) return "Attractive";
  if (avg <= 65) return "Moderate";
  return "Tough";
}

export function analyzeForces(data) {
  const forces = Array.isArray(data?.forces) ? data.forces : [];
  const avg = forces.length ? forces.reduce((s, f) => s + (Number(f.intensity) || 0), 0) / forces.length : 0;
  const strongest = [...forces].sort((a, b) => (Number(b.intensity) || 0) - (Number(a.intensity) || 0))[0];
  return { avg, attractiveness: Math.round(100 - avg), verdict: verdictFor(avg), strongest };
}
