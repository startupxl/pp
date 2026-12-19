import { num } from "../../lib/num";

export function defaultData() {
  return {
    shareholders: [
      { id: "s1", name: "Jane Doe (Founder)", type: "Common", shares: 4500000 },
      { id: "s2", name: "Aria Smith (Founder)", type: "Common", shares: 4500000 },
      { id: "s3", name: "Aether Capital", type: "Preferred (A)", shares: 5800000 },
    ],
    esopPoolShares: 2400000,
    newRoundShares: 0,
    newRoundHolderName: "New Investor",
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const SHARE_CLASSES = ["Common", "Preferred (A)", "Preferred (B)"];

/** Ownership before and after a new round. Same rules as before; odd values count as 0. */
export function analyzeEquity(data) {
  const stored = Array.isArray(data?.shareholders) ? data.shareholders : [];
  const holders = [
    ...stored.map((h) => ({ ...h, name: String(h?.name ?? ""), type: String(h?.type ?? ""), shares: num(h?.shares) })),
    { id: "esop", name: "Option pool", type: "ESOP", shares: num(data?.esopPoolShares) },
  ];
  const totalShares = holders.reduce((s, h) => s + h.shares, 0);
  const preRound = holders.map((h) => ({ ...h, ownership: totalShares > 0 ? (h.shares / totalShares) * 100 : 0 }));
  const founderPct = preRound.filter((h) => h.type === "Common" && h.name.toLowerCase().includes("founder")).reduce((s, h) => s + h.ownership, 0);
  const investorPct = preRound.filter((h) => h.type.startsWith("Preferred")).reduce((s, h) => s + h.ownership, 0);
  const esopPct = preRound.at(-1).ownership;

  const newShares = num(data?.newRoundShares);
  const postTotal = totalShares + newShares;
  const postRound = preRound.map((h) => ({ ...h, postOwnership: postTotal > 0 ? (h.shares / postTotal) * 100 : h.ownership }));
  const newHolderPostOwnership = postTotal > 0 ? (newShares / postTotal) * 100 : 0;
  const avgDilution = newShares > 0 && postRound.length ? postRound.reduce((s, h) => s + (h.postOwnership - h.ownership), 0) / postRound.length : 0;

  return { totalShares, preRound, founderPct, investorPct, esopPct, postTotal, postRound, newHolderPostOwnership, avgDilution, newShares };
}
