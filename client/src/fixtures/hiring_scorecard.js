// A hiring manager deciding on a senior backend engineer after the final loop.
export const title = "Senior backend engineer: Priya";
export const full = {
  candidateName: "Priya Raman",
  roleName: "Senior backend engineer",
  criteria: [
    { id: "c1", label: "System design", weight: 40, rating: 4 },
    { id: "c2", label: "Cultural Fit", weight: 30, rating: 3 },
    { id: "c3", label: "Relevant experience", weight: 30, rating: 5 },
  ],
  interviewers: [
    { id: "i1", name: "Jordan Smith", round: "System design", score: 8.2, recommendation: "Strong hire" },
    { id: "i2", name: "Elena Vance", round: "Values", score: 7.4, recommendation: "Hire" },
    { id: "i3", name: "Sam Ortiz", round: "Coding", score: 7.9, recommendation: "Hire" },
  ],
  notes: "Clear thinker on trade-offs. Wants to mentor; check team has room for that.",
  recommendation: "hire",
};
export const sparse = {};
