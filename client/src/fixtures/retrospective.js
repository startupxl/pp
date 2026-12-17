// A product team's sprint 14 retro.
export const title = "Sprint 14 retro";
export const full = {
  columns: {
    start: [
      { id: "n1", text: "Demo to a real clinic every Friday", votes: 4 },
      { id: "n2", text: "Write the release note before merging", votes: 1 },
    ],
    stop: [
      { id: "n3", text: "Starting new work on Thursday afternoon", votes: 2 },
      { id: "n4", text: "Hotfixing without a second reviewer", votes: 5 },
    ],
    continue: [{ id: "n5", text: "Pairing on the gnarly booking bugs", votes: 3 }],
  },
  actionItems: [
    { id: "a1", text: "Book a Friday demo slot with the Leeds clinic", done: true, priority: true },
    { id: "a2", text: "Add a required reviewer rule for hotfix branches", done: false, priority: false },
  ],
};
export const sparse = {};
