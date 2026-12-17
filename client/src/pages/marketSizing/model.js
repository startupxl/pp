// Market sizing: the page's existing shares, viability score and classification.
export function sampleSizing() {
  return { tam: 1200000000, sam: 450000000, som: 25000000, notes: "" };
}

export function fmt(n) {
  const num = Number(n) || 0;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(1)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num}`;
}

export function computeSizing(data = {}) {
  const tam = Number(data.tam) || 0;
  const sam = Number(data.sam) || 0;
  const som = Number(data.som) || 0;
  const samOfTamPct = tam > 0 ? (sam / tam) * 100 : 0;
  const somOfSamPct = sam > 0 ? (som / sam) * 100 : 0;
  const somOfTamPct = tam > 0 ? (som / tam) * 100 : 0;
  let viability;
  let classification;
  if (somOfSamPct <= 0) {
    viability = 0;
    classification = "Incomplete";
  } else if (somOfSamPct <= 15) {
    viability = Math.round(60 + (somOfSamPct / 15) * 30);
    classification = "Realistic";
  } else if (somOfSamPct <= 30) {
    viability = Math.round(90 - ((somOfSamPct - 15) / 15) * 20);
    classification = "Aggressive";
  } else {
    viability = Math.max(20, Math.round(70 - (somOfSamPct - 30)));
    classification = "Highly aggressive";
  }
  viability = Math.max(0, Math.min(100, viability));
  let summary;
  if (tam <= 0 || sam <= 0 || som <= 0) summary = "Enter all three markets to see how realistic your target is.";
  else if (classification !== "Realistic") summary = `Your target is ${somOfSamPct.toFixed(1)}% of the serviceable market, an aggressive goal for 1–2 years. Check you have the sales capacity before sharing it.`;
  else summary = `Your target is a realistic ${somOfSamPct.toFixed(1)}% of the serviceable market, which is ${samOfTamPct.toFixed(1)}% of the total. There's room to widen your scope later.`;
  return { tam, sam, som, samOfTamPct, somOfSamPct, somOfTamPct, viability, classification, summary, complete: tam > 0 && sam > 0 && som > 0 };
}

export function sizeWarning(data = {}) {
  const tam = Number(data.tam) || 0;
  const sam = Number(data.sam) || 0;
  const som = Number(data.som) || 0;
  if (tam > 0 && sam > tam) return "Serviceable market can't be bigger than the total market.";
  if (sam > 0 && som > sam) return "Obtainable share can't be bigger than the serviceable market.";
  return null;
}
