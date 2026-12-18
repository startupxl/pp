// The charter's rules, unchanged from the original page.
export const STATUS_OPTIONS = ["Completed", "In Progress", "Pending", "Planned"];
export const statusLabel = (s) => (s === "In Progress" ? "In progress" : s);

const arr = (v) => (Array.isArray(v) ? v : []);

export function computeCompletion(data) {
  const purposeScore = String(data.purpose || "").trim() ? 100 : 0;
  const objectivesScore = arr(data.objectives).length > 0 ? 100 : 0;
  const milestones = arr(data.milestones);
  const milestonesScore = milestones.length ? Math.round((milestones.filter((m) => m.status === "Completed").length / milestones.length) * 100) : 0;
  const criteria = arr(data.successCriteria);
  const criteriaScore = criteria.length ? Math.round((criteria.filter((c) => c.done).length / criteria.length) * 100) : 0;
  const risksScore = arr(data.risks).length > 0 ? 100 : 0;
  const requirementsScore = arr(data.requirements).length > 0 ? 100 : 0;
  return Math.round((purposeScore + objectivesScore + milestonesScore + criteriaScore + risksScore + requirementsScore) / 6);
}

export const SECTIONS = [
  { key: "purpose", label: "Purpose", next: "write the purpose" },
  { key: "objectives", label: "Objectives", next: "add an objective" },
  { key: "milestones", label: "Milestones", next: "add a milestone" },
  { key: "successCriteria", label: "Success criteria", next: "add success criteria" },
  { key: "risks", label: "Risks", next: "add a risk" },
  { key: "requirements", label: "Requirements", next: "add a requirement" },
];

export const sectionDone = (data, key) => (key === "purpose" ? !!String(data.purpose || "").trim() : arr(data[key]).length > 0);
