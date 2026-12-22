// What a save may contain: only the fields the app edits, each of the right kind and size.
// Anything else in the request (an owner, an id, dates) is dropped before it reaches the store.
import { frameworks } from "./seed.js";

export class InvalidInput extends Error {
  status = 400;
}

const TOOLS = new Set(frameworks.map((f) => f.tool).filter(Boolean));
const STAGES = ["context", "analysis", "strategy"];
const MAX_TITLE = 255; // the column's length
const MAX_CONTEXT = 100_000;

const RULES = {
  title: [(v) => typeof v === "string" && v.length <= MAX_TITLE, `A title can be up to ${MAX_TITLE} characters.`],
  data: [(v) => typeof v === "object" && v !== null && !Array.isArray(v), "The document's data couldn't be read."],
  type: [(v) => TOOLS.has(v), "We don't know that kind of document."],
  contextText: [(v) => typeof v === "string" && v.length <= MAX_CONTEXT, "Your notes are too long to save. Keep them under 100,000 characters."],
  frameworkId: [(v) => Number.isInteger(v) && v > 0, "We don't know that framework."],
  stage: [(v) => STAGES.includes(v), "We don't know that stage."],
  committed: [(v) => typeof v === "boolean", "Say true or false for committed."],
};

/** The listed fields from a request body, checked. Missing and null fields are left out. Throws InvalidInput. */
export function pick(body, fields) {
  const out = {};
  for (const field of fields) {
    const value = body?.[field];
    if (value === undefined || value === null) continue;
    const [ok, message] = RULES[field];
    if (!ok(value)) throw new InvalidInput(message);
    out[field] = value;
  }
  return out;
}

/** A search filter from the address bar: text, or nothing. */
export const queryText = (v) => (typeof v === "string" ? v.slice(0, 200) : undefined);
