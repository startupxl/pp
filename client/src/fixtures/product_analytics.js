// A founder reviewing the app's numbers before planning the next month.
export const title = "October product review";
export const full = {
  northStar: { label: "Invoices sent by customers", current: 2842, target: 4000 },
  dailyActive: [
    { day: "Mon", pct: 40 },
    { day: "Tue", pct: 55 },
    { day: "Wed", pct: 42 },
    { day: "Thu", pct: 72 },
    { day: "Fri", pct: 65 },
    { day: "Sat", pct: 20 },
    { day: "Sun", pct: 15 },
  ],
  cohorts: [
    { id: "co1", label: "Oct 02", size: 1240, retention: [100, 42, 38, 31, 28, 24] },
    { id: "co2", label: "Oct 09", size: 1412, retention: [100, 45, 41, 35, 30] },
    { id: "co3", label: "Oct 16", size: 988, retention: [100, 40, 36, 32] },
  ],
  features: [
    { id: "f1", name: "Invoice templates", adoption: 82 },
    { id: "f2", name: "Payment reminders", adoption: 64 },
    { id: "f3", name: "Team reports", adoption: 41 },
    { id: "f4", name: "Custom branding", adoption: 29 },
  ],
};
export const sparse = {};
