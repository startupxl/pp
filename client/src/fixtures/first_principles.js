// Rethinking how a small clinic books appointments.
export const title = "Why do patients need a receptionist to book?";
export const full = {
  assumptions: [
    { id: "a1", text: "Patients prefer to phone" },
    { id: "a2", text: "Only staff can see the diary" },
  ],
  truths: [
    { id: "t1", title: "Patients need a time that suits them", description: "Most calls are about moving an existing booking.", derivedFrom: "Booking has to happen during opening hours" },
    { id: "t2", title: "A slot is free or it isn't", description: "", derivedFrom: null },
  ],
  solution: { title: "Self-service booking with a live diary", description: "Patients book and move slots online; staff handle only exceptions.", initializedAt: "2026-11-20T10:00:00.000Z" },
};
export const sparse = {};
