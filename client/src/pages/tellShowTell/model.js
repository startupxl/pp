export const DEFAULT_CHECKLIST = [
  { label: "Clear objective", hint: "You say what the audience should do by the end.", done: false },
  { label: "Proof attached", hint: "A customer quote, case study or number backs the main claim.", done: false },
  { label: "Demo ready", hint: "The thing you'll show works end to end.", done: false },
];

const str = (v) => (typeof v === "string" ? v : "");
const pad = (list, n) => {
  const arr = Array.isArray(list) ? list : [];
  return arr.length >= n ? arr : [...arr, ...Array(n - arr.length).fill("")];
};

/** Fills what's missing (in memory only) and keeps every stored item. */
export function withDefaults(data) {
  const d = data || {};
  return {
    ...d,
    hook: str(d.hook),
    agendaPoints: pad(d.agendaPoints, 2),
    evidenceNotes: str(d.evidenceNotes),
    checklist: Array.isArray(d.checklist) && d.checklist.length ? d.checklist : DEFAULT_CHECKLIST,
    takeaways: pad(d.takeaways, 3),
    cta: str(d.cta),
  };
}

const filled = (v) => String(v ?? "").trim().length > 0;

// Rule-based readiness, unchanged from the old page (tops out at 97), made safe for odd values.
export function analyzeTST(data) {
  const d = withDefaults(data);
  const hookFilled = filled(d.hook);
  const agendaFilled = d.agendaPoints.filter(filled).length;
  const evidenceFilled = filled(d.evidenceNotes);
  const takeawaysFilled = d.takeaways.filter(filled).length;
  const ctaFilled = filled(d.cta);
  const checklistDone = d.checklist.filter((c) => c?.done).length;

  const introScore = (hookFilled ? 12 : 0) + agendaFilled * 6;
  const bodyScore = (evidenceFilled ? 15 : 0) + (checklistDone / d.checklist.length) * 25;
  const outroScore = takeawaysFilled * 6 + (ctaFilled ? 15 : 0);
  const readiness = Math.max(0, Math.min(100, Math.round(introScore + bodyScore + outroScore)));

  const missing = [];
  if (!hookFilled) missing.push("a one-sentence hook");
  if (agendaFilled < 2) missing.push("both agenda points");
  if (!evidenceFilled) missing.push("supporting evidence");
  if (checklistDone < d.checklist.length) missing.push(`${d.checklist.length - checklistDone} checklist item${d.checklist.length - checklistDone === 1 ? "" : "s"}`);
  if (takeawaysFilled < 3) missing.push(`${3 - takeawaysFilled} takeaway${3 - takeawaysFilled === 1 ? "" : "s"}`);
  if (!ctaFilled) missing.push("a call to action");

  let phase = "Intro";
  if (readiness >= 70) phase = "Ready to deliver";
  else if (evidenceFilled || checklistDone > 0 || hookFilled) phase = "Body";
  if (takeawaysFilled > 0 || ctaFilled) phase = readiness >= 70 ? "Ready to deliver" : "Outro";

  return { readiness, missing, phase, checklistDone, hookFilled, agendaFilled, evidenceFilled, takeawaysFilled, ctaFilled };
}
