// Pricing & packaging: the page's existing revenue split (ARR = price × users × 12).
export function samplePricing() {
  return {
    tiers: [
      { id: "seed", name: "Seed", price: 29, users: 1200 },
      { id: "pro", name: "Pro", price: 99, users: 450 },
      { id: "enterprise", name: "Enterprise", price: 850, users: 45 },
    ],
    competitors: [
      { id: "compA", name: "Competitor A", features: { "Core API Access": false, "SSO / SAML": true } },
      { id: "compB", name: "Competitor B", features: { "Core API Access": true, "SSO / SAML": false } },
    ],
    featureList: ["Core API Access", "SSO / SAML"],
    ourFeatures: { "Core API Access": true, "SSO / SAML": false },
  };
}

const num = (v) => Number(v) || 0;

export function analyzePricing(data) {
  const tiers = (Array.isArray(data?.tiers) ? data.tiers : []).map((t, index) => ({ ...t, index, mrr: num(t.price) * num(t.users), arr: num(t.price) * num(t.users) * 12 }));
  const totalArr = tiers.reduce((s, t) => s + t.arr, 0);
  const tierShare = tiers.map((t) => ({ ...t, sharePct: totalArr > 0 ? (t.arr / totalArr) * 100 : 0 }));
  const dominantTier = tierShare.reduce((max, t) => (max === null || t.arr > max.arr ? t : max), null);
  return { tierShare, totalArr, totalMrr: totalArr / 12, dominantTier };
}
