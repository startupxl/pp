import { num } from "../../lib/num";

export function defaultData() {
  return {
    stages: [
      { id: "applied", label: "Applied", count: 1240 },
      { id: "screened", label: "Screened", count: 148 },
      { id: "interviewed", label: "Interviewed", count: 41 },
      { id: "offered", label: "Offered", count: 14 },
      { id: "hired", label: "Hired", count: 12 },
    ],
    sources: [
      { id: "s1", name: "LinkedIn Professional", count: 452 },
      { id: "s2", name: "Internal Referrals", count: 310 },
      { id: "s3", name: "Public Job Boards", count: 228 },
    ],
    timeToHireDays: 24,
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

/** Stage-to-stage conversion, the worst step (stages with no conversion are skipped), applicant-to-hire rate and source shares. Same rules as before. */
export function analyzeFunnel(data) {
  const stages = list(data?.stages);
  const withConversion = stages.map((s, i) => {
    const prev = stages[i - 1];
    const conversion = prev && num(prev?.count) > 0 ? (num(s?.count) / num(prev.count)) * 100 : null;
    return { ...s, conversion };
  });
  const bottleneck = withConversion
    .slice(1)
    .reduce((worst, s) => (s.conversion === null ? worst : worst === null || s.conversion < worst.conversion ? s : worst), null);
  const overallConversion = stages.length && num(stages[0]?.count) > 0 ? (num(stages[stages.length - 1]?.count) / num(stages[0].count)) * 100 : 0;

  const sources = list(data?.sources);
  const totalSourced = sources.reduce((s, src) => s + num(src?.count), 0);
  const withPct = sources.map((s) => ({ ...s, pct: totalSourced > 0 ? (num(s?.count) / totalSourced) * 100 : 0 }));
  const topSource = withPct.reduce((max, s) => (max === null || num(s.count) > num(max.count) ? s : max), null);

  return { withConversion, bottleneck, overallConversion, withPct, topSource };
}
