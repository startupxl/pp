// A scheduling app team working out why clinics switch tools.
export const title = "Why clinics switch schedulers";
export const full = {
  jobStories: [
    { id: "j1", when: "a patient cancels last minute", want: "fill the slot from the waitlist", so: "my day stays fully booked" },
    { id: "j2", when: "I plan next week's rota", want: "see who's on leave at a glance", so: "I don't double-book a clinician" },
  ],
  functionalJobs: ["Fill cancelled slots fast", "Send reminders without manual work"],
  emotionalJobs: ["Feel in control of a chaotic day"],
  socialJobs: ["Look organised to patients"],
  opportunities: [
    { id: "o1", name: "Waitlist auto-fill", importance: 9, satisfaction: 3 },
    { id: "o2", name: "Leave calendar", importance: 7, satisfaction: 6 },
    { id: "o3", name: "SMS reminders", importance: 8, satisfaction: 7 },
  ],
};
export const sparse = {};
