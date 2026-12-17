import { FRAMEWORK_META, whenToUse } from "./frameworkMeta.js";

const STOP = new Set(
  "a an and are as at be but by can do does for from get how i if in into is it its me my of on or our should so that the their them then there they this to us we what when where which who why will with would you your about need want".split(" ")
);

/** Lowercase words from free text; hyphenated words also count joined ("sign-ups" -> "signups"). */
export function tokens(text) {
  const out = new Set();
  for (const raw of String(text || "").toLowerCase().match(/[a-z0-9&'-]+/g) || []) {
    const word = raw.replace(/^['-]+|['-]+$/g, "");
    if (word.length < 3 || STOP.has(word)) continue;
    out.add(word);
    if (word.includes("-")) out.add(word.replace(/-/g, ""));
  }
  return [...out];
}

// "prices" matches "price", "dropped" matches "drop": a shared start of 4+ letters.
function matches(word, candidate) {
  if (word === candidate) return true;
  const n = Math.min(word.length, candidate.length);
  if (n < 4) return false;
  const stem = Math.max(4, n - 2);
  return word.slice(0, stem) === candidate.slice(0, stem);
}

function hits(words, haystackWords) {
  return words.filter((w) => haystackWords.some((h) => matches(w, h))).length;
}

/**
 * Up to `limit` frameworks that fit what the person typed, best first, one per tool.
 * Keywords count most, then the name, then the description and "use it when" line.
 */
function scoreOf(f, words) {
  const keywords = FRAMEWORK_META[f.tool]?.keywords || [];
  return (
    3 * hits(words, keywords) +
    2 * hits(words, tokens(f.name)) +
    hits(words, tokens(`${f.description || ""} ${whenToUse(f)}`))
  );
}

function ranked(words, frameworks, { onePerTool }) {
  const scored = [];
  const seen = new Set();
  for (const f of frameworks) {
    if (!f?.tool) continue;
    if (onePerTool) {
      if (seen.has(f.tool)) continue;
      seen.add(f.tool);
    }
    const score = scoreOf(f, words);
    if (score > 0) scored.push({ f, score });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      Number(Boolean(b.f.featured)) - Number(Boolean(a.f.featured)) ||
      a.f.name.localeCompare(b.f.name)
  );
  return scored.map((s) => s.f);
}

/** Library search: every framework that matches, best first. Empty query returns the list unchanged. */
export function searchFrameworks(text, frameworks) {
  const words = tokens(text);
  return words.length ? ranked(words, frameworks, { onePerTool: false }) : frameworks;
}

export function suggestFrameworks(text, frameworks, limit = 3) {
  const words = tokens(text);
  if (!words.length) return [];
  const picks = ranked(words, frameworks, { onePerTool: true }).slice(0, limit);
  // Top up a short list with other frameworks for the same goal as the best match.
  if (picks.length && picks.length < limit) {
    const goal = FRAMEWORK_META[picks[0].tool]?.goal;
    const chosen = new Set(picks.map((f) => f.tool));
    const extra = [];
    for (const f of frameworks) {
      if (!f?.tool || chosen.has(f.tool) || FRAMEWORK_META[f.tool]?.goal !== goal) continue;
      chosen.add(f.tool);
      extra.push(f);
    }
    extra.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.name.localeCompare(b.name));
    picks.push(...extra.slice(0, limit - picks.length));
  }
  return picks;
}
