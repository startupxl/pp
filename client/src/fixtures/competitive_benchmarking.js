// A project management tool against two rivals. Scores are 1–5.
export const title = "How we stack up against Asana and Linear";
export const full = {
  us: "Tasklane",
  competitors: [
    { id: "comp1", name: "Asana" },
    { id: "comp2", name: "Linear" },
  ],
  axes: [
    { id: "pricing", label: "Pricing" },
    { id: "speed", label: "Speed" },
    { id: "depth", label: "Depth" },
    { id: "security", label: "Security" },
    { id: "support", label: "Support" },
    { id: "ux", label: "UX" },
  ],
  scores: {
    pricing: { us: 5, comp1: 3, comp2: 4 },
    speed: { us: 4, comp1: 3, comp2: 5 },
    depth: { us: 3, comp1: 5, comp2: 3 },
    security: { us: 4, comp1: 4, comp2: 4 },
    support: { us: 2, comp1: 4, comp2: 3 },
    ux: { us: 5, comp1: 3, comp2: 4 },
  },
  features: [
    { id: "feat1", name: "Offline mode", ourNote: "Full offline editing on mobile.", tier: "leader" },
    { id: "feat2", name: "Timeline view", ourNote: "", tier: "parity" },
    { id: "feat3", name: "SSO and SCIM", ourNote: "Enterprise plan only, due Q3.", tier: "gap" },
  ],
};
export const sparse = {};
