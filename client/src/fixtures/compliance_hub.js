// A 30-person SaaS getting ready for its first SOC 2 audit.
export const title = "SOC 2 and GDPR readiness";
export const full = {
  frameworks: [
    {
      id: "soc2", name: "SOC 2 Type II", subtitle: "Security and confidentiality",
      items: [
        { id: "s1", label: "Access control policy review", done: true },
        { id: "s2", label: "Encryption at rest verified", done: true },
        { id: "s3", label: "Vendor risk assessment", done: false },
        { id: "s4", label: "Intrusion detection log export", done: false },
      ],
    },
    {
      id: "gdpr", name: "GDPR", subtitle: "EU personal data",
      items: [
        { id: "g1", label: "DPAs signed with sub-processors", done: true },
        { id: "g2", label: "Cookie policy updated", done: false },
        { id: "g3", label: "Access request process", done: true },
      ],
    },
  ],
  documents: [
    { id: "d1", name: "Information security policy", owner: "Sarah Chen", status: "Verified" },
    { id: "d2", name: "Background check records", owner: "Alex Rivera", status: "Pending" },
  ],
  deadlines: [
    { id: "dl1", label: "Annual privacy impact assessment", urgency: "Overdue" },
    { id: "dl2", label: "CCPA data mapping update", urgency: "Next 7 Days" },
    { id: "dl3", label: "SOC 2 audit kickoff", urgency: "Next Month" },
  ],
};
export const sparse = {};
