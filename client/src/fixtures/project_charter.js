// Charter for rolling out online booking across 12 clinics.
export const title = "Online booking rollout charter";
export const full = {
  purpose: "Let patients at our 12 clinics book their own appointments online, so reception spends less time on the phone and fewer slots go unfilled.",
  objectives: [
    { id: "obj1", label: "Phone bookings", value: "Down 40%", description: "Measured over the four weeks after go-live." },
    { id: "obj2", label: "Rollout time", value: "Under 6 weeks", description: "From pilot clinic to the last clinic live." },
  ],
  milestones: [
    { id: "mile1", name: "Pilot live in Leeds", date: "2026-02-02", status: "Completed" },
    { id: "mile2", name: "All northern clinics live", date: "2026-02-23", status: "In Progress" },
    { id: "mile3", name: "All clinics live", date: "2026-03-16", status: "Planned" },
  ],
  successCriteria: [
    { id: "sc1", text: "Patients can book, move and cancel without calling", done: true },
    { id: "sc2", text: "Reception staff trained at every clinic", done: false },
  ],
  risks: [
    { id: "risk1", title: "Double bookings during the switch", description: "Old and new calendars disagree for a day." },
  ],
  requirements: [
    { id: "req1", text: "Works with our practice management system" },
    { id: "req2", text: "Meets NHS data security standards" },
  ],
};
export const sparse = {};
