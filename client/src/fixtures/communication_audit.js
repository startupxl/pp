// A product marketer auditing the launch email series.
export const title = "Launch email audit";
export const full = {
  scores: { clarity: 80, tone: 75, conciseness: 60 },
  redundantTerms: [
    { id: "t1", term: "seamless", count: 7 },
    { id: "t2", term: "best-in-class", count: 4 },
    { id: "t3", term: "seamless", count: 2 },
  ],
  rewrites: [
    { id: "r1", original: "We are excited to announce that", rewrite: "Today you can", applied: true },
    { id: "r2", original: "In order to get started", rewrite: "To start", applied: false },
  ],
};
export const sparse = {};
