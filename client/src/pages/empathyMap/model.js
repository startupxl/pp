export function defaultData() {
  return { personaName: "", says: [], does: [], thinks: [], feels: [], pains: [], gains: [] };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const QUADRANTS = ["says", "thinks", "does", "feels"];
const list = (v) => (Array.isArray(v) ? v : []);

/** How complete the map is, and what the pains-to-gains balance suggests. Same scoring as before. */
export function analyzeEmpathy(data) {
  const filledQuadrants = QUADRANTS.filter((k) => list(data?.[k]).length > 0).length;
  const totalNotes = QUADRANTS.reduce((s, k) => s + list(data?.[k]).length, 0);
  const pains = list(data?.pains).length;
  const gains = list(data?.gains).length;
  const completeness = Math.round((filledQuadrants / QUADRANTS.length) * 60 + Math.min(20, totalNotes * 2));
  const balanceBonus = pains > 0 && gains > 0 ? 20 : 0;
  const empathyScore = Math.min(100, completeness + balanceBonus);

  let insight = "Add notes to each quadrant and list pains and gains to see what to lead with.";
  if (pains > gains) insight = `More pains than gains (${pains} vs ${gains}). Remove the biggest frustration before pitching anything new.`;
  else if (gains > pains) insight = `More gains than pains (${gains} vs ${pains}). Lead with the outcomes they already want.`;
  else if (pains > 0) insight = `Pains and gains are balanced (${pains} each). Frame it as: remove one, unlock the other.`;

  return { filledQuadrants, totalNotes, pains, gains, empathyScore, insight };
}
