const txt = (v) => String(v ?? "");
const arr = (v) => (Array.isArray(v) ? v : []);

const SAMPLE = {
  problem: "Onboarding completion rate dropped 18% last month",
  whys: [
    { id: "w1", text: "The setup wizard added a new mandatory integration step" },
    { id: "w2", text: "The integration step requires a technical API key most users don't have handy" },
    { id: "w3", text: "The team assumed all users were technical based on early beta testers" },
    { id: "w4", text: "" },
    { id: "w5", text: "" },
  ],
  rootCause: "",
};

/** In memory only: the old sample for a brand-new document, otherwise whys padded to five. */
export function withDefaults(stored = {}) {
  if (stored.problem === undefined && stored.whys === undefined) return { ...structuredClone(SAMPLE), ...stored };
  const whys = [...arr(stored.whys)];
  while (whys.length < 5) whys.push({ id: `w${whys.length + 1}`, text: "" });
  return { problem: "", rootCause: "", ...stored, whys };
}

// Rule-based progress, unchanged from the old page (safe for a missing text).
export function analyzeFiveWhys(data = {}) {
  const filled = arr(data.whys).filter((w) => txt(w?.text).trim().length > 0);
  const depth = filled.length;
  const complete = depth >= 5 || txt(data.rootCause).trim().length > 0;
  return { depth, complete };
}

export function deepestAnswer(data = {}) {
  const filled = arr(data.whys).filter((w) => txt(w?.text).trim());
  return filled.length ? txt(filled.at(-1).text).trim() : "";
}
