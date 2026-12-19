import { num, numOrNull } from "../../lib/num";

export function defaultData() {
  return {
    runwayMonths: 18.4,
    capTable: [
      { id: "c1", holder: "Founders", pct: 52.4 },
      { id: "c2", holder: "Lead Investors", pct: 28.1 },
      { id: "c3", holder: "Angel Syndicate", pct: 11.5 },
      { id: "c4", holder: "ESOP Pool", pct: 8.0 },
    ],
    updateSections: [
      { id: "u1", name: "Executive Summary", note: "Highlights since the last update", done: true },
      { id: "u2", name: "Key Metrics & KPIs", note: "Active users, MRR, churn", done: true },
      { id: "u3", name: "The Ask", note: "Where you need investor help", done: false },
    ],
    documents: [
      { id: "d1", name: "Series A Term Sheet", type: "pdf" },
      { id: "d2", name: "Articles of Incorporation", type: "doc" },
      { id: "d3", name: "Q3 Board Deck - Final", type: "slides" },
      { id: "d4", name: "Consolidated Financials FY24", type: "sheet" },
    ],
    activity: [],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const DOC_TYPES = [
  { value: "pdf", label: "PDF" },
  { value: "doc", label: "Doc" },
  { value: "slides", label: "Slides" },
  { value: "sheet", label: "Sheet" },
];

const list = (v) => (Array.isArray(v) ? v : []);

/** Update readiness, ownership and runway. Same thresholds as before; a blank runway has no flag. */
export function analyzeInvestorRelations(data) {
  const capTable = list(data?.capTable);
  const sections = list(data?.updateSections);
  const totalPct = capTable.reduce((s, c) => s + num(c?.pct), 0);
  const founderPct = num(capTable.find((c) => /founder/i.test(String(c?.holder ?? "")))?.pct);
  const dilutionRisk = founderPct < 50 ? "high" : founderPct < 60 ? "moderate" : "low";
  const doneCount = sections.filter((s) => s?.done).length;
  const updateProgress = sections.length ? Math.round((doneCount / sections.length) * 100) : 0;
  const runway = numOrNull(data?.runwayMonths);
  const runwayFlag = runway === null ? null : runway < 6 ? "critical" : runway < 12 ? "watch" : "healthy";
  return { totalPct, founderPct, dilutionRisk, updateProgress, doneCount, sectionCount: sections.length, runwayFlag };
}
