// Power/interest grid: the page's existing thresholds and samples.
export const QUADRANTS = {
  manage: { label: "Manage closely", desc: "High power, high interest. Your key players.", tactics: ["Weekly one-to-one", "Involve them in early decisions"] },
  satisfy: { label: "Keep satisfied", desc: "High power, low interest. Meet their needs without detail.", tactics: ["Monthly summary"] },
  inform: { label: "Keep informed", desc: "Low power, high interest. Keep their support.", tactics: ["Update every two weeks"] },
  monitor: { label: "Monitor", desc: "Low power, low interest. Minimum effort.", tactics: ["Check in each quarter"] },
};
export const ORDER = ["manage", "satisfy", "inform", "monitor"];

export function quadrantFor(power, interest) {
  const p = Number(power) || 0;
  const i = Number(interest) || 0;
  if (p >= 50 && i >= 50) return "manage";
  if (p >= 50) return "satisfy";
  if (i >= 50) return "inform";
  return "monitor";
}

export function group(stakeholders) {
  const g = { manage: [], satisfy: [], inform: [], monitor: [] };
  (Array.isArray(stakeholders) ? stakeholders : []).forEach((s, index) => g[quadrantFor(s?.power, s?.interest)].push({ ...s, index }));
  return g;
}

export function sampleStakeholders() {
  return [
    { id: "s1", name: "CEO Office", role: "Executive Sponsor", power: 85, interest: 30 },
    { id: "s2", name: "Tech Lead", role: "Implementation", power: 65, interest: 80 },
    { id: "s3", name: "Lead Investor", role: "Board", power: 90, interest: 70 },
    { id: "s4", name: "Suppliers", role: "Vendor", power: 25, interest: 20 },
    { id: "s5", name: "Community", role: "End Users", power: 15, interest: 75 },
  ];
}
