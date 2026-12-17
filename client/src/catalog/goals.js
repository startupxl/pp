// What people come to get done. Home and the Library group frameworks by these.
export const GOALS = [
  { key: "root-cause", label: "Find the root of a problem", icon: "account_tree", blurb: "Something's off and you need to know why before you fix it." },
  { key: "make-a-case", label: "Make a case people say yes to", icon: "campaign", blurb: "Turn your thinking into an argument a busy reader follows." },
  { key: "money", label: "Plan the money", icon: "payments", blurb: "Runway, margins, forecasts and who owns what." },
  { key: "compete", label: "Decide where to compete", icon: "flag", blurb: "Where you win, where you don't, and what to build on." },
  { key: "prioritise", label: "Decide what comes first", icon: "low_priority", blurb: "Too much to do. Pick, sequence and commit." },
  { key: "team", label: "Lead and grow a team", icon: "groups", blurb: "Roles, feedback, hiring and how the team works together." },
  { key: "customers", label: "Customers and market", icon: "person_search", blurb: "Who buys, why, how many, and how you reach them." },
];

export const GOAL_BY_KEY = Object.fromEntries(GOALS.map((g) => [g.key, g]));
