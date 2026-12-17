// Who does what in a clinic booking-system launch.
export const title = "Booking system launch: who does what";
export const full = {
  people: [
    { id: "p1", name: "Priya Shah", role: "Product lead" },
    { id: "p2", name: "Tom Reid", role: "Engineering" },
    { id: "p3", name: "Aisha Khan", role: "Clinic operations" },
  ],
  tasks: [
    { id: "t1", name: "Choose the booking vendor", assignments: { p1: "A", p2: "C", p3: "C" } },
    { id: "t2", name: "Connect to the patient records system", assignments: { p1: "A", p2: "R", p3: "I" } },
    { id: "t3", name: "Train reception staff", assignments: { p1: "I", p3: "A" } },
    { id: "t4", name: "Write the patient announcement", assignments: { p1: "A", p3: "A" } },
  ],
};
export const sparse = {};
