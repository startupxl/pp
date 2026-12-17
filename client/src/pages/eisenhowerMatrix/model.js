// The Eisenhower page's rules, unchanged from the original page.
export const ORDER = ["do", "schedule", "delegate", "delete"];
export const QUADRANTS = {
  do: { label: "Do first", desc: "Urgent and important", advice: "Handle these yourself, now." },
  schedule: { label: "Schedule", desc: "Important, not urgent", advice: "Block time for these. This is where strategy happens." },
  delegate: { label: "Delegate", desc: "Urgent, not important", advice: "Hand these off if you can." },
  // Stored key stays "delete"; shown as "Drop" so it isn't confused with removing a task.
  delete: { label: "Drop", desc: "Neither urgent nor important", advice: "Drop these, or batch them for later." },
};

export function sampleTasks() {
  return [
    { id: "t1", text: "Respond to investor diligence request", urgent: true, important: true },
    { id: "t2", text: "Write Q3 product roadmap", urgent: false, important: true },
    { id: "t3", text: "Approve routine expense reports", urgent: true, important: false },
    { id: "t4", text: "Reorganize the shared drive folder structure", urgent: false, important: false },
  ];
}

export function quadrantFor(urgent, important) {
  if (urgent && important) return "do";
  if (!urgent && important) return "schedule";
  if (urgent && !important) return "delegate";
  return "delete";
}

export function analyzeEisenhower(data) {
  const tasks = (Array.isArray(data?.tasks) ? data.tasks : []).map((t, index) => ({ ...t, index, quadrant: quadrantFor(t.urgent, t.important) }));
  const grouped = { do: [], schedule: [], delegate: [], delete: [] };
  tasks.forEach((t) => grouped[t.quadrant].push(t));
  const overloaded = grouped.do.length > grouped.schedule.length && grouped.do.length >= 3;
  return { tasks, grouped, overloaded };
}
