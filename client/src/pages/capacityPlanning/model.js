// Capacity rules, unchanged from the original page.
export function tierFor(pct) {
  if (pct >= 110) return { label: "Critical", tone: "bg-flag-tint text-flag", bar: "bg-flag" };
  if (pct >= 100) return { label: "High", tone: "bg-flag-tint text-flag", bar: "bg-flag" };
  if (pct >= 70) return { label: "Optimal", tone: "bg-success-tint text-success-ink", bar: "bg-success" };
  return { label: "Available", tone: "bg-bg-soft text-ink-2", bar: "bg-accent" };
}

export function analyzeCapacity(input) {
  const members = Array.isArray(input) ? input : [];
  if (members.length === 0) return { avgUtilization: 0, overAllocated: [], withPct: [], insight: "Add team members to see capacity insights." };
  const withPct = members.map((m, index) => ({
    ...m,
    index,
    pct: Number(m.capacityHours) > 0 ? Math.round(((Number(m.allocatedHours) || 0) / Number(m.capacityHours)) * 100) : 0,
  }));
  const avgUtilization = Math.round(withPct.reduce((s, m) => s + m.pct, 0) / withPct.length);
  const overAllocated = withPct.filter((m) => m.pct > 100).sort((a, b) => b.pct - a.pct);
  const underAllocated = withPct.filter((m) => m.pct < 90).sort((a, b) => a.pct - b.pct);
  let insight = "Team capacity looks balanced.";
  if (overAllocated.length > 0 && underAllocated.length > 0) {
    const over = overAllocated[0];
    const under = underAllocated[0];
    const overHours = Number(over.allocatedHours) - Number(over.capacityHours);
    const underRoom = Number(under.capacityHours) - Number(under.allocatedHours);
    const moveHours = Math.max(1, Math.round(Math.min(overHours, underRoom)));
    insight = `Reassign ~${moveHours}h from ${over.name} (${over.pct}%) to ${under.name} (${under.pct}%) to balance load.`;
  } else if (overAllocated.length > 0) {
    insight = `${overAllocated[0].name} is over-allocated at ${overAllocated[0].pct}% with no one else free to take the overflow. Consider hiring or cutting scope.`;
  }
  return { avgUtilization, overAllocated, withPct, insight };
}

export const projectPct = (p) => (Number(p.totalHours) > 0 ? Math.min(100, Math.round((Number(p.allocatedHours) / Number(p.totalHours)) * 100)) : 0);
