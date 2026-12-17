// Why support tickets keep growing at a SaaS company.
export const title = "Why support load keeps climbing";
export const full = {
  nodes: [
    { id: "n1", kind: "stock", label: "Open tickets", x: 80, y: 80 },
    { id: "n2", kind: "flow", label: "New tickets a day", x: 380, y: 60 },
    { id: "n3", kind: "stock", label: "Agent burnout", x: 380, y: 260 },
    { id: "n4", kind: "flow", label: "Tickets closed a day", x: 80, y: 280 },
  ],
  edges: [
    { id: "e1", from: "n2", to: "n1", loop: "reinforcing" },
    { id: "e2", from: "n1", to: "n3", loop: "reinforcing" },
    { id: "e3", from: "n3", to: "n4", loop: "balancing" },
    { id: "e4", from: "n4", to: "n1", loop: "balancing" },
  ],
  leveragePoints: [
    { id: "lp1", priority: "High", title: "Fix the top 3 ticket causes", description: "Half of tickets come from three setup steps.", impact: 80 },
  ],
};
export const sparse = {};
