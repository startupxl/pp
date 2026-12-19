const list = (v) => (Array.isArray(v) ? v : []);

export function defaultData() {
  return {
    frameworks: [
      {
        id: "soc2",
        name: "SOC2 Type II",
        subtitle: "Security & Confidentiality",
        items: [
          { id: "s1", label: "Access control policy review", done: true },
          { id: "s2", label: "Encryption at rest verification", done: true },
          { id: "s3", label: "Vendor risk assessment", done: false },
          { id: "s4", label: "Intrusion detection log export", done: false },
        ],
      },
      {
        id: "gdpr",
        name: "GDPR Privacy",
        subtitle: "EU Data Compliance",
        items: [
          { id: "g1", label: "DPA with sub-processors", done: true },
          { id: "g2", label: "Updated Cookie Policy", done: false },
          { id: "g3", label: "Data Subject Access Requests", done: true },
          { id: "g4", label: "Right to be forgotten workflow", done: false },
        ],
      },
    ],
    documents: [
      { id: "d1", name: "Information Security Policy.pdf", owner: "Sarah Chen", status: "Verified" },
      { id: "d2", name: "AWS Environment Logs Q3.csv", owner: "System", status: "Verified" },
      { id: "d3", name: "HR Background Checks", owner: "Alex Rivera", status: "Pending" },
    ],
    deadlines: [
      { id: "dl1", label: "Annual Privacy Impact Assessment", urgency: "Overdue" },
      { id: "dl2", label: "CCPA Data Mapping Update", urgency: "Next 7 Days" },
      { id: "dl3", label: "SOC2 Audit Kickoff", urgency: "Next Month" },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** Stored urgency values keep their old spelling; labels are sentence case. */
export const URGENCIES = [
  { value: "Overdue", label: "Overdue" },
  { value: "Next 7 Days", label: "Next 7 days" },
  { value: "Next Month", label: "Next month" },
  { value: "Later", label: "Later" },
];

export const DOC_STATUSES = ["Verified", "Pending"];

/** Controls done across every framework, and deadlines marked overdue. Same rules as before. */
export function analyzeCompliance(data) {
  const withProgress = list(data?.frameworks).map((f) => {
    const items = list(f?.items);
    const done = items.filter((i) => i?.done).length;
    return { ...f, done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
  });
  const totalItems = withProgress.reduce((s, f) => s + f.total, 0);
  const totalDone = withProgress.reduce((s, f) => s + f.done, 0);
  const readinessScore = totalItems ? Math.round((totalDone / totalItems) * 100) : 0;
  const overdueCount = list(data?.deadlines).filter((d) => d?.urgency === "Overdue").length;
  return { withProgress, totalItems, totalDone, readinessScore, overdueCount };
}
