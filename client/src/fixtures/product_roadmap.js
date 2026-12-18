// A dental scheduling product's yearly roadmap.
export const title = "Clinic scheduler: next 12 months";
export const full = {
  quarters: [
    { id: "q1", label: "Q1: Foundation", milestones: [
      { id: "m1", category: "Feature", title: "Online booking for new patients", description: "Patients book a first visit from the clinic's website.", progress: 80 },
      { id: "m2", category: "Reliability", title: "Stop double bookings", description: "Lock a slot while someone is booking it.", progress: 60 },
    ] },
    { id: "q2", label: "Q2: Scaling", milestones: [
      { id: "m3", category: "Integration", title: "Sync with practice management systems", description: "Two-way sync with the top two systems clinics use.", progress: 20 },
    ] },
    { id: "q3", label: "Q3: Ecosystem", milestones: [
      { id: "m4", category: "Feature", title: "Text reminders that cut no-shows", description: "Reminder 48 and 2 hours before, with one-tap rebooking.", progress: 0 },
    ] },
    { id: "q4", label: "Q4: Intelligence", milestones: [] },
  ],
};
export const sparse = {};
