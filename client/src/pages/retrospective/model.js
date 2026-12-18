// The retrospective's rules, unchanged from the original page.
export const COLUMNS = [
  { key: "start", label: "Start", icon: "play_arrow", hint: "Something to try next sprint" },
  { key: "stop", label: "Stop", icon: "stop", hint: "Something that slowed you down" },
  { key: "continue", label: "Continue", icon: "sync", hint: "Something that worked" },
];

const notesIn = (columns, key) => (Array.isArray(columns?.[key]) ? columns[key] : []);

export function analyzeRetro(columns, actionItems) {
  const totalNotes = COLUMNS.reduce((s, c) => s + notesIn(columns, c.key).length, 0);
  if (totalNotes === 0) return { insight: "Add sticky notes to Start, Stop, and Continue to begin the retrospective." };
  const allNotes = COLUMNS.flatMap((c) => notesIn(columns, c.key).map((n) => ({ ...n, column: c.label })));
  const topVoted = [...allNotes].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0];
  const actions = Array.isArray(actionItems) ? actionItems : [];
  const doneActions = actions.filter((a) => a.done).length;
  const insight = actions.length > 0 ? `${doneActions} of ${actions.length} actions done.` : "Turn the top-voted notes into actions to close the loop.";
  return { insight, topVoted, doneActions, totalActions: actions.length };
}

export const vote = (note, delta) => ({ ...note, votes: Math.max(0, (Number(note.votes) || 0) + delta) });
