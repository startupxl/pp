// A hiring manager planning a new product designer's first month.
export const title = "Onboarding: Leah, product designer";
export const full = {
  employeeName: "Leah Okafor",
  phases: [
    { id: "p1", label: "Before day one", tasks: [{ id: "t1", label: "Laptop shipped", done: true }, { id: "t2", label: "Figma and Slack accounts ready", done: true }] },
    { id: "p2", label: "Week 1: Settling in", tasks: [
      { id: "t3", label: "Company orientation", done: true },
      { id: "t4", label: "Meet your onboarding buddy", done: false },
      { id: "t5", label: "Read the design system docs", done: false },
    ] },
    { id: "p3", label: "Month 1: First project", tasks: [{ id: "t6", label: "Ship the settings page redesign", done: false }, { id: "t7", label: "30-day check-in with manager", done: false }] },
  ],
  contacts: [
    { id: "c1", name: "Jordan Smith", role: "Manager" },
    { id: "c2", name: "Sarah Jenkins", role: "Onboarding buddy" },
  ],
};
export const sparse = {};
