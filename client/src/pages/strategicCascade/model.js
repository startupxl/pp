// Playing to Win: the five cascading choices, stored as the page stores them:
// steps.aspiration.value, steps.whereToPlay.tags[], steps.howToWin.{advantage, valueDriver, description},
// steps.capabilities.value, steps.managementSystems.value.
export const CHOICES = [
  { key: "aspiration", label: "Winning aspiration", short: "Aspiration", kind: "text", question: "What does winning look like for you, in numbers?", example: "Become the app nurses use to pass English exams, with 50,000 paying learners by 2028" },
  { key: "whereToPlay", label: "Where to play", short: "Where to play", kind: "tags", question: "Which customers, regions and channels will you focus on?", example: "Nurses moving to the UK; Philippines and India; hospital recruiters" },
  { key: "howToWin", label: "How to win", short: "How to win", kind: "howToWin", question: "Why will those customers choose you over the alternatives?", example: "Practice built from real exam scenarios, marked by former examiners" },
  { key: "capabilities", label: "Capabilities", short: "Capabilities", kind: "text", question: "What must you be great at to win there?", example: "A network of former examiners; a content pipeline that ships weekly" },
  { key: "managementSystems", label: "Management systems", short: "Systems", kind: "text", question: "What routines and measures keep these choices on track?", example: "Monthly pass-rate review with recruiter partners" },
];
export const ADVANTAGE_OPTIONS = ["Differentiation (Premium Experience)", "Low Cost (High Efficiency)", "Niche Focus (Deep Expertise)"];

const str = (v) => (typeof v === "string" ? v : "");

/** Completion by the choice's own kind, not a stored type (older documents have none). */
export function isComplete(choice, step) {
  if (!step) return false;
  if (choice.kind === "tags") return Array.isArray(step.tags) && step.tags.length > 0;
  if (choice.kind === "howToWin") return Boolean(str(step.description).trim());
  return Boolean(str(step.value).trim());
}

const list = (items) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const clean = (t) => str(t).trim().replace(/[.\s]+$/, "");

export function statement(steps = {}) {
  const [a, w, h] = CHOICES;
  if (![a, w, h].every((c) => isComplete(c, steps[c.key]))) return null;
  return `We aim to ${clean(steps.aspiration.value)}, by playing in ${list(steps.whereToPlay.tags.map(clean))}, and winning through ${clean(steps.howToWin.description)}.`;
}
